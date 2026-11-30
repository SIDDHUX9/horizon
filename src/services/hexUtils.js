/**
 * Pure hex and constant-time byte comparison utilities for Midnight addresses,
 * contract hashes, and commitment digests.
 */

export function stripHexPrefix(hex) {
  return String(hex ?? '').trim().replace(/^0x/i, '').toLowerCase();
}

export function ensureHexPrefix(hex) {
  const clean = stripHexPrefix(hex);
  return clean ? `0x${clean}` : '0x';
}

export function isValidHexLength(hex, expectedBytes) {
  const clean = stripHexPrefix(hex);
  if (clean.length !== expectedBytes * 2) return false;
  return /^[0-9a-f]+$/.test(clean);
}

export function bytesEqualConstantTime(a, b) {
  if (!(a instanceof Uint8Array) || !(b instanceof Uint8Array) || a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}
