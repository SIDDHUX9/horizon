import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDtiBps,
  maxAllowedDebtForIncome,
  classifyDtiBand,
} from '../src/services/dtiCalculator.js';

test('computeDtiBps and maxAllowedDebtForIncome mirror Compact DTI inequalities', () => {
  assert.equal(computeDtiBps(15_000n, 60_000n), 2500);
  assert.equal(computeDtiBps(5_000n, 0n), 10000);
  assert.equal(maxAllowedDebtForIncome(80_000n, 4000), 32_000n);
  assert.equal(classifyDtiBand(1500), 'Low Leverage');
  assert.equal(classifyDtiBand(3500), 'Balanced');
  assert.equal(classifyDtiBand(5000), 'High Leverage');
});
