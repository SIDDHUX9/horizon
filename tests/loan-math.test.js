import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateTotalDue,
  calculateRemainingDue,
  calculateRepaymentProgressPct,
  calculateInstallmentPlan,
  calculateTermElapsedPct,
  classifyPoolRiskTier,
} from '../src/services/loanMath.js';

test('calculateTotalDue matches cross-multiplied Compact repayment threshold', () => {
  assert.equal(calculateTotalDue(40000n, 600), 42400n);
  // Ceiling rounding when principal * rate is not divisible by 10000
  assert.equal(calculateTotalDue(100n, 333), 104n);
  assert.equal(calculateTotalDue(0n, 500), 0n);
});

test('calculateRemainingDue and progress percentage clamp cleanly', () => {
  assert.equal(calculateRemainingDue(40000n, 600, 10000n), 32400n);
  assert.equal(calculateRemainingDue(40000n, 600, 50000n), 0n);
  assert.equal(calculateRepaymentProgressPct(40000n, 600, 21200n), 50);
  assert.equal(calculateRepaymentProgressPct(40000n, 600, 99999n), 100);
});

test('calculateInstallmentPlan sums exactly to totalDue', () => {
  const plan = calculateInstallmentPlan(10001n, 500, 2592000n, 4);
  const sum = plan.installments.reduce((acc, item) => acc + item.amount, 0n);
  assert.equal(sum, plan.totalDue);
  assert.equal(plan.installments.length, 4);
  assert.equal(plan.installments[3].offsetSeconds, 2592000n);
});

test('calculateTermElapsedPct and classifyPoolRiskTier handle boundaries', () => {
  assert.equal(calculateTermElapsedPct(1000n, 2000n, 500n), 0);
  assert.equal(calculateTermElapsedPct(1000n, 2000n, 1500n), 50);
  assert.equal(calculateTermElapsedPct(1000n, 2000n, 2500n), 100);

  assert.equal(
    classifyPoolRiskTier({ min_collateral_ratio_bps: 17500, max_debt_to_income_bps: 3000, interest_rate_bps: 500 }).label,
    'Conservative'
  );
  assert.equal(
    classifyPoolRiskTier({ min_collateral_ratio_bps: 12000, max_debt_to_income_bps: 4500, interest_rate_bps: 1000 }).label,
    'High Yield'
  );
  assert.equal(
    classifyPoolRiskTier({ min_collateral_ratio_bps: 15000, max_debt_to_income_bps: 4000, interest_rate_bps: 600 }).label,
    'Balanced'
  );
});
