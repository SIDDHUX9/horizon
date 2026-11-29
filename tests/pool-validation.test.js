import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateCreatePoolInput,
  validateLoanRequestInput,
  validateRepayInput,
} from '../src/services/poolValidation.js';

test('validateCreatePoolInput accepts valid parameters and rejects Compact invariant violations', () => {
  const ok = validateCreatePoolInput({
    depositAmount: 100_000n,
    minIncome: 50_000n,
    maxDtiBps: 4000,
    minCollateralRatioBps: 15000,
    interestRateBps: 850,
    termDurationSeconds: 2_592_000n,
  });
  assert.equal(ok.valid, true);
  assert.deepEqual(ok.errors, []);

  const bad = validateCreatePoolInput({
    depositAmount: 0n,
    minIncome: 0n,
    maxDtiBps: 12000,
    minCollateralRatioBps: 9000,
    interestRateBps: 0,
    termDurationSeconds: 10n,
  });
  assert.equal(bad.valid, false);
  assert.equal(bad.errors.length, 6);
});

test('validateLoanRequestInput checks liquidity and cross-multiplied collateral ratio floor', () => {
  const ok = validateLoanRequestInput({
    requestedAmount: 10_000n,
    collateralDeposit: 15_000n,
    poolLiquidity: 50_000n,
    minCollateralRatioBps: 15000,
  });
  assert.equal(ok.valid, true);

  const undercollateralized = validateLoanRequestInput({
    requestedAmount: 10_000n,
    collateralDeposit: 12_000n,
    poolLiquidity: 50_000n,
    minCollateralRatioBps: 15000,
  });
  assert.equal(undercollateralized.valid, false);
  assert.match(undercollateralized.errors[0], /below pool minimum/i);
});

test('validateRepayInput requires positive payment against active balance', () => {
  assert.equal(validateRepayInput({ repayAmount: 500n, remainingDue: 1000n }).valid, true);
  assert.equal(validateRepayInput({ repayAmount: 0n, remainingDue: 1000n }).valid, false);
  assert.equal(validateRepayInput({ repayAmount: 500n, remainingDue: 0n }).valid, false);
});
