/**
 * Canonical serialization and schema validation for HorizonPrivateState snapshots
 * stored in local encrypted LevelDB or portable recovery exports.
 */

export const SNAPSHOT_SCHEMA_VERSION = 'horizon-snapshot/v1';

export function validatePrivateSnapshotBounds(snapshot) {
  const errors = [];
  if (!snapshot || typeof snapshot !== 'object') {
    return { valid: false, errors: ['Snapshot payload must be an object.'] };
  }
  try {
    const income = BigInt(snapshot.actual_income ?? 0);
    const debt = BigInt(snapshot.existing_debt ?? 0);
    if (income <= 0n) errors.push('actual_income must be greater than 0.');
    if (debt < 0n) errors.push('existing_debt cannot be negative.');
  } catch {
    errors.push('actual_income and existing_debt must be valid integers.');
  }

  const dti = Number(snapshot.computed_dti_ratio);
  const cr = Number(snapshot.computed_collateral_ratio);
  if (!Number.isInteger(dti) || dti < 0 || dti > 100000) {
    errors.push('computed_dti_ratio must be an integer basis-points value.');
  }
  if (!Number.isInteger(cr) || cr < 0) {
    errors.push('computed_collateral_ratio must be a non-negative integer.');
  }

  const saltHex =
    typeof snapshot.salt === 'string'
      ? snapshot.salt.replace(/^0x/i, '').toLowerCase()
      : Buffer.from(snapshot.salt || []).toString('hex');
  if (!/^[0-9a-f]{64}$/.test(saltHex)) {
    errors.push('salt must be a 32-byte (64-hex) blinding factor.');
  }

  return { valid: errors.length === 0, errors, normalizedSalt: saltHex };
}

export function serializePrivateSnapshot(snapshot, meta = {}) {
  const check = validatePrivateSnapshotBounds(snapshot);
  if (!check.valid) {
    throw new Error(`Invalid private snapshot: ${check.errors.join(' ')}`);
  }
  return JSON.stringify(
    {
      schema: SNAPSHOT_SCHEMA_VERSION,
      exportedAt: meta.exportedAt || new Date().toISOString(),
      network: meta.network || 'preview',
      snapshot: {
        actual_income: BigInt(snapshot.actual_income).toString(),
        existing_debt: BigInt(snapshot.existing_debt).toString(),
        computed_dti_ratio: Number(snapshot.computed_dti_ratio),
        computed_collateral_ratio: Number(snapshot.computed_collateral_ratio),
        salt: check.normalizedSalt,
      },
    },
    null,
    2
  );
}

export function parsePrivateSnapshot(jsonText) {
  const parsed = JSON.parse(String(jsonText || ''));
  if (parsed?.schema !== SNAPSHOT_SCHEMA_VERSION || !parsed.snapshot) {
    throw new Error(`Unsupported snapshot schema; expected ${SNAPSHOT_SCHEMA_VERSION}.`);
  }
  const check = validatePrivateSnapshotBounds(parsed.snapshot);
  if (!check.valid) {
    throw new Error(`Corrupt snapshot fields: ${check.errors.join(' ')}`);
  }
  return {
    schema: parsed.schema,
    exportedAt: parsed.exportedAt || null,
    network: parsed.network || 'preview',
    snapshot: {
      actual_income: BigInt(parsed.snapshot.actual_income),
      existing_debt: BigInt(parsed.snapshot.existing_debt),
      computed_dti_ratio: Number(parsed.snapshot.computed_dti_ratio),
      computed_collateral_ratio: Number(parsed.snapshot.computed_collateral_ratio),
      salt: check.normalizedSalt,
    },
  };
}
