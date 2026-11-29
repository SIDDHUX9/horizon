import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const src = fs.readFileSync(
  path.resolve(dir, '../src/services/underwritingPreflight.ts'),
  'utf8'
);

test('underwritingPreflight uses compactRuntime.persistentHash with FinancialSnapshot layout', () => {
  assert.ok(src.includes('compactRuntime.persistentHash('));
  assert.ok(src.includes('actual_income: uint64Type'));
  assert.ok(src.includes('existing_debt: uint64Type'));
  assert.ok(src.includes('computed_dti_ratio: uint32Type'));
  assert.ok(src.includes('computed_collateral_ratio: uint32Type'));
  assert.ok(src.includes('salt: bytes32Type'));
});

test('underwritingPreflight mirrors every horizon.compact inequality plus DTI consistency', () => {
  const requiredChecks = [
    'income_positive',
    'pool_liquidity',
    'min_income',
    'max_dti',
    'min_collateral_ratio',
    'collateral_consistency',
    'dti_consistency',
  ];
  for (const id of requiredChecks) {
    assert.ok(src.includes(`id: '${id}'`), `missing preflight check: ${id}`);
  }
});
