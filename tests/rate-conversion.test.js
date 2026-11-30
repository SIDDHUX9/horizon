import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bpsToPercentString,
  percentToBps,
  aprBpsToTermRateBps,
  dustSpecksToTdust,
} from '../src/services/rateConversion.js';

test('rateConversion converts basis points, prorated period rates, and DUST cleanly', () => {
  assert.equal(bpsToPercentString(850), '8.50%');
  assert.equal(percentToBps(8.5), 850);
  assert.equal(percentToBps(-2), 0);
  assert.equal(aprBpsToTermRateBps(1000, 365), 1000);
  assert.equal(dustSpecksToTdust(2_500_000n), '2.5 tDUST');
});
