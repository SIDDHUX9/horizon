import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateAttestationEnvelopeShape,
  isAttestationExpired,
} from '../src/services/creditAttestationSchema.js';

test('validateAttestationEnvelopeShape accepts complete envelope and flags missing fields', () => {
  const bad = validateAttestationEnvelopeShape({ payload: {} });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.length >= 4);

  const ok = validateAttestationEnvelopeShape({
    payload: { issuer: 'Deel Global Payroll', subject: '0xabc', expiresAt: 2000000000000 },
    signature: 'sig-base64',
    publicKeyJwk: { kty: 'EC', crv: 'P-256' },
  });
  assert.equal(ok.valid, true);
});

test('isAttestationExpired evaluates millisecond expiration cleanly', () => {
  assert.equal(isAttestationExpired(1000, 999), false);
  assert.equal(isAttestationExpired(1000, 1000), true);
  assert.equal(isAttestationExpired(0, 1000), true);
});
