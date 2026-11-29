import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  computePrivateCreditProfile,
  createAndSignAttestation,
  verifyAttestationEnvelope,
  encryptPrivateBackup,
  decryptPrivateBackup,
} from '../src/services/creditScoringCore.js';

test('computePrivateCreditProfile rewards on-time settlements and penalizes liquidations', () => {
  const unscored = computePrivateCreditProfile([], [], false);
  assert.equal(unscored.tier, 'Unscored');
  assert.equal(unscored.score, 580);

  const primeLoans = [
    { loan_id: 'l1', loan_amount: 40000n, total_repaid: 42400n, due_date: 2000n, status: 'REPAID' },
    { loan_id: 'l2', loan_amount: 60000n, total_repaid: 63600n, due_date: 5000n, status: 'REPAID' },
    { loan_id: 'l3', loan_amount: 80000n, total_repaid: 84800n, due_date: 8000n, status: 'REPAID' },
    { loan_id: 'l4', loan_amount: 80000n, total_repaid: 84800n, due_date: 9000n, status: 'REPAID' },
  ];
  const primeRepayments = [
    { loan_id: 'l1', timestamp: 1900n },
    { loan_id: 'l2', timestamp: 4800n },
    { loan_id: 'l3', timestamp: 7900n },
    { loan_id: 'l4', timestamp: 8900n },
  ];
  const prime = computePrivateCreditProfile(primeLoans, primeRepayments, true);
  assert.equal(prime.tier, 'Prime');
  assert.ok(prime.score >= 760);
  assert.equal(prime.onTimeRatePct, 100);
  assert.equal(prime.recommendedCollateralFloorBps, 11000);

  const penalized = computePrivateCreditProfile(
    [...primeLoans, { loan_id: 'l5', loan_amount: 50000n, total_repaid: 0n, due_date: 1000n, status: 'LIQUIDATED' }],
    primeRepayments,
    true
  );
  assert.ok(penalized.score < prime.score);
  assert.equal(penalized.liquidatedCount, 1);
});

test('ECDSA P-256 financial attestation signs, verifies, and rejects tampering or expiry', async () => {
  const now = 1_800_000_000_000;
  const envelope = await createAndSignAttestation({
    issuerName: 'Deel Payroll Sandbox',
    issuerKind: 'payroll-sandbox',
    actualIncome: '95000',
    existingDebt: '18000',
    validDays: 14,
    nowMs: now,
  });

  const valid = await verifyAttestationEnvelope(envelope, now + 1000);
  assert.equal(valid.valid, true);
  assert.equal(valid.expired, false);

  const tampered = {
    ...envelope,
    payload: { ...envelope.payload, actualIncome: '250000' },
  };
  const tamperedRes = await verifyAttestationEnvelope(tampered, now + 1000);
  assert.equal(tamperedRes.valid, false);

  const expiredRes = await verifyAttestationEnvelope(envelope, now + 15 * 86400 * 1000);
  assert.equal(expiredRes.valid, false);
  assert.equal(expiredRes.expired, true);
});

test('encrypted private-state backup round-trips BigInt snapshots and rejects wrong passwords', async () => {
  const payload = {
    snapshot: {
      actual_income: 95000n,
      existing_debt: 18000n,
      computed_dti_ratio: 1895,
      computed_collateral_ratio: 15000,
      salt: '0x' + 'aa'.repeat(32),
    },
    commitment: '0x' + 'bb'.repeat(32),
  };

  const bundle = await encryptPrivateBackup(payload, 'horizon-test-pass');
  assert.equal(bundle.includes('95000'), false);

  const restored = await decryptPrivateBackup(bundle, 'horizon-test-pass');
  assert.equal(restored.snapshot.actual_income, 95000n);
  assert.equal(restored.snapshot.existing_debt, 18000n);
  assert.equal(restored.commitment, payload.commitment);

  await assert.rejects(() => decryptPrivateBackup(bundle, 'wrong-password'), /Incorrect password/);
});
