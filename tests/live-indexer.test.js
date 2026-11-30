import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(dir, '..');

test('MidnightLiveIndexer exposes GraphQL v4 getContractDeployDetails query and normalizes addresses', () => {
  const src = fs.readFileSync(path.join(root, 'src/services/midnightLiveIndexer.ts'), 'utf8');
  assert.match(src, /static async getContractDeployDetails\(/);
  assert.match(src, /contractAction\(address:\$a\)/);
  assert.match(src, /\.\.\. on ContractDeploy/);
  assert.match(src, /\^\[0-9a-f\]\{64\}\$/);
  assert.match(src, /getNetworkPreset/);
});
