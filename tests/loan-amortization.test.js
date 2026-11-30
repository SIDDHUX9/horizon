import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAccruedInterest,
  buildRepaymentSchedule,
  estimatePayoffSavings,
} from '../src/services/loanAmortization.js';

test('computeAccruedInterest prorates interest strictly between 0 and full term', () => {
  assert.equal(computeAccruedInterest(10_000n, 1000, 0n, 100n), 0n);
  assert.equal(computeAccruedInterest(10_000n, 1000, 50n, 100n), 500n);
  assert.equal(computeAccruedInterest(10_000n, 1000, 200n, 100n), 1000n);
});

test('buildRepaymentSchedule divides remaining balance cleanly into exact tranches', () => {
  const schedule = buildRepaymentSchedule({
    principal: 10_000n,
    interestRateBps: 1000,
    alreadyRepaid: 1_000n,
    installments: 3,
  });
  assert.equal(schedule.length, 3);
  const sum = schedule.reduce((acc, item) => acc + item.amount, 0n);
  assert.equal(sum, 10_000n);
  assert.equal(schedule[2].cumulativeAfter, 11_000n);
});

test('estimatePayoffSavings reports remaining payoff and settlement status', () => {
  const open = estimatePayoffSavings(10_000n, 800, 2_000n);
  assert.equal(open.totalDue, 10_800n);
  assert.equal(open.remainingToPayoff, 8_800n);
  assert.equal(open.cleared, false);
});
