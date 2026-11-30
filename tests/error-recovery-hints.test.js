import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyInfrastructureError } from '../src/services/errorRecoveryHints.js';

test('classifyInfrastructureError categorizes proof server, LevelDB, and timeout failures', () => {
  const proof = classifyInfrastructureError('Error: connect ECONNREFUSED 127.0.0.1:6300');
  assert.equal(proof.category, 'proof-server-unreachable');
  assert.match(proof.hint, /6300/);

  const db = classifyInfrastructureError('abstract-level: database is closed');
  assert.equal(db.category, 'leveldb-locked');

  const net = classifyInfrastructureError('Request timed out contacting indexer');
  assert.equal(net.category, 'network-timeout');
});

test('classifyInfrastructureError returns unknown with null hint for unrecognized messages', () => {
  assert.deepEqual(classifyInfrastructureError('Unexpected assertion'), {
    category: 'unknown',
    hint: null,
  });
});
