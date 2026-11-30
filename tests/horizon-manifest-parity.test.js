import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(dir, '..');

test('contract-info.json, deployed-contract.json, ZKIR files, and client circuits stay in strict parity', () => {
  const contractInfo = JSON.parse(
    fs.readFileSync(path.join(root, 'src/contracts/compiled/compiler/contract-info.json'), 'utf8')
  );
  const deployed = JSON.parse(
    fs.readFileSync(path.join(root, 'src/contracts/deployed-contract.json'), 'utf8')
  );
  const clientSrc = fs.readFileSync(
    path.join(root, 'src/services/midnightProtocolClient.ts'),
    'utf8'
  );

  const infoCircuits = (contractInfo.circuits || []).map((c) => c.name).sort();
  const deployedCircuits = [...(deployed.circuits || [])].sort();

  assert.equal(infoCircuits.length, 5);
  assert.deepEqual(deployedCircuits, infoCircuits);
  for (const name of infoCircuits) {
    assert.ok(clientSrc.includes(`'${name}'`), `Missing circuit ${name} in midnightProtocolClient.ts`);
    const zkirPath = path.join(root, `src/contracts/compiled/zkir/${name}.zkir`);
    assert.equal(fs.existsSync(zkirPath), true, `Missing compiled ZKIR for ${name}`);
  }
});
