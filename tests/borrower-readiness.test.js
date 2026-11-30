import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateBorrowerReadiness } from '../src/services/borrowerReadiness.js';

test('evaluateBorrowerReadiness reports partial vs full completion cleanly', () => {
  const partial = evaluateBorrowerReadiness({
    walletConnected: true,
    deploymentVerified: true,
    hasPoolLiquidity: true,
    snapshotEligible: false,
    collateralSufficient: false,
  });
  assert.equal(partial.allReady, false);
  assert.equal(partial.passedCount, 3);
  assert.equal(partial.totalCount, 5);

  const ready = evaluateBorrowerReadiness({
    walletConnected: true,
    deploymentVerified: true,
    hasPoolLiquidity: true,
    snapshotEligible: true,
    collateralSufficient: true,
  });
  assert.equal(ready.allReady, true);
});
