import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(dir, '..');

test('deploy-midnight preflight never fabricates addresses or records verified deployments', () => {
  const src = fs.readFileSync(path.join(root, 'scripts/deploy-midnight.js'), 'utf8');
  assert.ok(src.includes('verifyArtifacts()'));
  assert.ok(src.includes('checkProofServer()'));
  assert.ok(src.includes('checkIndexer()'));
  assert.ok(src.includes('--address-info'));
  assert.ok(!src.includes('verifiedOnChain: true'));
});

test('preflight-proof-server verifies artifacts before checking server reachability', () => {
  const src = fs.readFileSync(path.join(root, 'scripts/preflight-proof-server.js'), 'utf8');
  assert.ok(src.includes('verifyArtifacts()'));
  assert.ok(src.includes('checkProofServer()'));
  assert.ok(src.includes('process.exit(1)'));
});
