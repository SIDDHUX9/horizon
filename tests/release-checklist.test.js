import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(dir, '..');

test('Horizon deployment, ProofServerSetupModal, and CLI scripts satisfy release readiness checklist', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  for (const script of ['deploy:live', 'check:live', 'inspect:state', 'check:endpoints', 'verify:deployment', 'ci']) {
    assert.ok(pkg.scripts?.[script], `Missing script ${script} in package.json`);
  }

  const record = JSON.parse(fs.readFileSync(path.join(root, 'src/contracts/deployed-contract.json'), 'utf8'));
  const evidence = JSON.parse(fs.readFileSync(path.join(root, 'src/contracts/deployment-verification.json'), 'utf8'));

  assert.equal(record.deploymentStatus, 'confirmed');
  assert.equal(record.verifiedOnChain, true);
  assert.equal(evidence.contractDeployedByTransaction, true);
  assert.equal(
    evidence.claimedContractAddress.toLowerCase(),
    record.contractAddress.toLowerCase()
  );

  const modalSrc = fs.readFileSync(path.join(root, 'src/components/ProofServerSetupModal.tsx'), 'utf8');
  assert.match(modalSrc, /Unlock full potential by setting up Docker Proof Server/);
  assert.match(modalSrc, /midnightntwrk\/proof-server:9\.0\.2/);
});
