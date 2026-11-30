import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCollateralRatioBps,
  minimumRequiredCollateral,
  computeCollateralBufferPct,
} from '../src/services/collateralMath.js';

test('minimumRequiredCollateral guarantees Compact cross-multiplication inequality holds', () => {
  const req = 33_333n;
  const floorBps = 15000;
  const minCol = minimumRequiredCollateral(req, floorBps);
  assert.ok(minCol * 10000n >= req * BigInt(floorBps));
  assert.ok((minCol - 1n) * 10000n < req * BigInt(floorBps));
});

test('computeCollateralRatioBps and buffer compute basis points cleanly', () => {
  assert.equal(computeCollateralRatioBps(75_000n, 50_000n), 15000);
  assert.equal(computeCollateralBufferPct(80_000n, 50_000n, 15000), 10);
});
