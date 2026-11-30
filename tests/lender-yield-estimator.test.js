import test from 'node:test';
import assert from 'node:assert/strict';
import { estimatePoolYieldProjection } from '../src/services/lenderYieldEstimator.js';

test('estimatePoolYieldProjection computes projected interest and utilization bps', () => {
  const res = estimatePoolYieldProjection({
    totalDeposited: 100000n,
    totalLent: 50000n,
    interestRateBps: 600,
    termDurationSeconds: 30n * 86400n,
  });

  assert.equal(res.utilizationBps, 5000);
  assert.equal(res.projectedTermInterest, 3000n);
  assert.equal(res.effectiveAnnualAprBps, 300);
  assert.ok(res.effectiveApyPct >= 3.0 && res.effectiveApyPct < 3.15);
});

test('estimatePoolYieldProjection handles empty pools safely', () => {
  const res = estimatePoolYieldProjection({
    totalDeposited: 0n,
    totalLent: 0n,
    interestRateBps: 500,
    termDurationSeconds: 86400n,
  });
  assert.deepEqual(res, {
    utilizationBps: 0,
    projectedTermInterest: 0n,
    effectiveAnnualAprBps: 0,
    effectiveApyPct: 0,
  });
});
