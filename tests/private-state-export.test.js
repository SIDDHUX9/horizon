import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SNAPSHOT_SCHEMA_VERSION,
  validatePrivateSnapshotBounds,
  serializePrivateSnapshot,
  parsePrivateSnapshot,
} from '../src/services/privateStateExport.js';

const VALID_SALT = 'a'.repeat(64);

test('serializePrivateSnapshot and parsePrivateSnapshot round-trip BigInt fields cleanly', () => {
  const raw = {
    actual_income: 120_000n,
    existing_debt: 24_000n,
    computed_dti_ratio: 2000,
    computed_collateral_ratio: 15000,
    salt: `0x${VALID_SALT.toUpperCase()}`,
  };
  const serialized = serializePrivateSnapshot(raw, {
    exportedAt: '2026-11-30T00:00:00.000Z',
    network: 'preview',
  });
  const parsed = parsePrivateSnapshot(serialized);
  assert.equal(parsed.schema, SNAPSHOT_SCHEMA_VERSION);
  assert.equal(parsed.snapshot.actual_income, 120_000n);
  assert.equal(parsed.snapshot.existing_debt, 24_000n);
  assert.equal(parsed.snapshot.salt, VALID_SALT);
});

test('validatePrivateSnapshotBounds rejects zero income and bad salt lengths', () => {
  const res = validatePrivateSnapshotBounds({
    actual_income: 0n,
    existing_debt: -1n,
    computed_dti_ratio: -5,
    computed_collateral_ratio: 15000,
    salt: '1234',
  });
  assert.equal(res.valid, false);
  assert.equal(res.errors.length, 4);
});
