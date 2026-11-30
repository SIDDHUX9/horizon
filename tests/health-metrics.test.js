import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeLoanHealthFactor,
  classifyBorrowerRiskBand,
  summarizeSystemHealth,
} from '../src/services/healthMetrics.js';

const ACTIVE_LOAN = {
  loan_id: 'l1',
  loan_amount: 10_000n,
  collateral_locked: 16_000n,
  interest_rate_bps: 1000,
  total_repaid: 0n,
  due_date: 1000n,
  status: 'ACTIVE',
};

test('computeLoanHealthFactor classifies healthy vs overdue liquidatable loans', () => {
  const healthy = computeLoanHealthFactor(ACTIVE_LOAN, 500n);
  assert.equal(healthy.status, 'Healthy');
  assert.equal(healthy.isOverdue, false);
  assert.ok(healthy.ratioPct > 140);

  const overdue = computeLoanHealthFactor(ACTIVE_LOAN, 1001n);
  assert.equal(overdue.status, 'Liquidatable');
  assert.equal(overdue.isOverdue, true);
});

test('classifyBorrowerRiskBand assigns Prime, Standard, and Elevated tiers cleanly', () => {
  assert.equal(classifyBorrowerRiskBand(2000, 18000), 'Prime');
  assert.equal(classifyBorrowerRiskBand(3500, 15000), 'Standard');
  assert.equal(classifyBorrowerRiskBand(5500, 12000), 'Elevated');
});

test('summarizeSystemHealth counts active healthy vs liquidatable positions', () => {
  const summary = summarizeSystemHealth([ACTIVE_LOAN], 1001n);
  assert.equal(summary.activeCount, 1);
  assert.equal(summary.liquidatableCount, 1);
  assert.equal(summary.healthyCount, 0);
});
