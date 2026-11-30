import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PROOF_SERVER_URL,
  getProofServerDockerCommand,
  isLoopbackProofServer,
  normalizeProofServerUrl,
} from '../src/services/proofServerConfig.js';

test('normalizeProofServerUrl trims slashes, defaults empty strings, and rejects file://', () => {
  assert.equal(normalizeProofServerUrl(''), DEFAULT_PROOF_SERVER_URL);
  assert.equal(normalizeProofServerUrl('http://127.0.0.1:6300/'), 'http://127.0.0.1:6300');
  assert.throws(() => normalizeProofServerUrl('ftp://localhost:6300'), /Unsupported proof server protocol/);
});

test('isLoopbackProofServer distinguishes local vs remote endpoints', () => {
  assert.equal(isLoopbackProofServer('http://127.0.0.1:6300'), true);
  assert.equal(isLoopbackProofServer('http://localhost:6300'), true);
  assert.equal(isLoopbackProofServer('https://proof.horizon.example'), false);
});

test('getProofServerDockerCommand validates port bounds', () => {
  assert.match(getProofServerDockerCommand(6300), /-p 6300:6300/);
  assert.match(getProofServerDockerCommand(-1), /-p 6300:6300/);
});
