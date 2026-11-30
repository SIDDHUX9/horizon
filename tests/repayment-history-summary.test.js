import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeRepaymentHistory } from '../src/services/repaymentHistorySummary.js';

test('summarizeRepaymentHistory aggregates count, average, peak, and due compliance', () => {
  const summary = summarizeRepaymentHistory(
    [
      { amount: 2500n, timestamp: 1700000100n },
      { amount: 7500n, timestamp: 1700000500n },
    ],
    1700001000n
  );

  assert.equal(summary.count, 2);
  assert.equal(summary.totalRepaid, 10000n);
  assert.equal(summary.averageInstallment, 5000n);
  assert.equal(summary.largestInstallment, 7500n);
  assert.equal(summary.lastRepaidAt, 1700000500n);
  assert.equal(summary.allBeforeDue, true);
});

test('summarizeRepaymentHistory flags late payment and handles empty history', () => {
  const empty = summarizeRepaymentHistory([], 100n);
  assert.equal(empty.count, 0);
  assert.equal(empty.averageInstallment, 0n);

  const late = summarizeRepaymentHistory([{ amount: 100n, timestamp: 200n }], 150n);
  assert.equal(late.allBeforeDue, false);
});
