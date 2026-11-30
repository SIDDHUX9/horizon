import test from 'node:test';
import assert from 'node:assert/strict';
import { auditPayloadForCleartextSecrets } from '../src/services/snapshotPrivacyAudit.js';

test('auditPayloadForCleartextSecrets passes encrypted ciphertext envelopes', () => {
  const payload = JSON.stringify({ version: 1, cipher: 'base64-aes-gcm-ciphertext', iv: 'abcd1234' });
  const audit = auditPayloadForCleartextSecrets(payload, ['supersecretpassphrase', 'abcdef0123456789']);
  assert.equal(audit.safe, true);
  assert.equal(audit.leakedTokens.length, 0);
});

test('auditPayloadForCleartextSecrets flags cleartext secret tokens and rejects empty payloads', () => {
  const leaked = auditPayloadForCleartextSecrets('{"salt":"deadbeefcafebabe"}', ['deadbeefcafebabe']);
  assert.equal(leaked.safe, false);
  assert.deepEqual(leaked.leakedTokens, ['deadbeefcafebabe']);

  const empty = auditPayloadForCleartextSecrets('   ');
  assert.equal(empty.safe, false);
});
