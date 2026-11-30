import test from 'node:test';
import assert from 'node:assert/strict';
import {
  recordProofLatency,
  clearProofLatencySamples,
  getProofLatencySummary,
} from '../src/services/proofTimingStats.js';

test('proofTimingStats computes average, p95, and circuit-filtered summaries cleanly', () => {
  clearProofLatencySamples();
  recordProofLatency('requestLoan', 1200, true);
  recordProofLatency('requestLoan', 2400, true);
  recordProofLatency('repayLoan', 900, false);

  const all = getProofLatencySummary();
  assert.equal(all.count, 3);
  assert.equal(all.avgMs, 1500);
  assert.equal(all.p95Ms, 2400);
  assert.equal(all.successRatePct, 67);

  const loansOnly = getProofLatencySummary('requestLoan');
  assert.equal(loansOnly.count, 2);
  assert.equal(loansOnly.successRatePct, 100);
});
