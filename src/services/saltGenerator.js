/**
 * Cryptographic 32-byte blinding salt generation and validation for
 * Horizon FinancialSnapshot commitments.
 */

export function generateBlindingSaltHex() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  // Guarantee non-zero salt entropy even against degenerate mocks.
  if (bytes.every((b) => b === 0)) {
    bytes[0] = 1;
  }
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function isValidBlindingSalt(saltHex) {
  const clean = String(saltHex ?? '').trim().replace(/^0x/i, '').toLowerCase();
  return /^[0-9a-f]{64}$/.test(clean) && !/^0+$/.test(clean);
}
