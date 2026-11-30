/**
 * Schema validation and expiration formatting for ECDSA P-256 financial attestations.
 */

export function validateAttestationEnvelopeShape(envelope) {
  const errors = [];
  if (!envelope || typeof envelope !== 'object') {
    return { valid: false, errors: ['Attestation envelope must be an object.'] };
  }
  if (!envelope.payload || typeof envelope.payload !== 'object') {
    errors.push('Missing attestation payload.');
  } else {
    if (!envelope.payload.issuer) errors.push('Missing issuer name.');
    if (!envelope.payload.subject) errors.push('Missing subject address.');
    if (Number(envelope.payload.expiresAt || 0) <= 0) errors.push('Invalid expiresAt timestamp.');
  }
  if (!envelope.signature || typeof envelope.signature !== 'string') {
    errors.push('Missing ECDSA signature.');
  }
  if (!envelope.publicKeyJwk || typeof envelope.publicKeyJwk !== 'object') {
    errors.push('Missing issuer P-256 publicKeyJwk.');
  }
  return { valid: errors.length === 0, errors };
}

export function isAttestationExpired(expiresAtMs, nowMs = Date.now()) {
  const exp = Number(expiresAtMs ?? 0);
  if (!Number.isFinite(exp) || exp <= 0) return true;
  return nowMs >= exp;
}
