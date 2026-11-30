import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();

test('WhitepaperPage.tsx reflects live verified Preview deployment and zero stale demo claims', () => {
  const page = fs.readFileSync(path.join(root, 'src/components/WhitepaperPage.tsx'), 'utf8');
  const deployed = JSON.parse(
    fs.readFileSync(path.join(root, 'src/contracts/deployed-contract.json'), 'utf8')
  );

  assert.equal(deployed.verifiedOnChain, true);
  assert.ok(page.includes('HORIZON_CIRCUIT_META'));
  assert.ok(page.includes('compactc v0.36.1'));
  assert.ok(page.includes('VERIFIED ON MIDNIGHT PREVIEW'));
  assert.ok(!page.includes('no verified deployment'));
  assert.ok(!page.includes('Open Borrower Demo'));
  assert.ok(!page.includes('Circuit proofs and on-chain settlement are not enabled yet'));
});

test('WHITEPAPER.md records verified Midnight Preview deployment and Proof Server setup', () => {
  const doc = fs.readFileSync(path.join(root, 'WHITEPAPER.md'), 'utf8');
  const deployed = JSON.parse(
    fs.readFileSync(path.join(root, 'src/contracts/deployed-contract.json'), 'utf8')
  );

  assert.ok(doc.includes(deployed.contractAddress));
  assert.ok(doc.includes(deployed.deployTxHash));
  assert.ok(doc.includes('midnightntwrk/proof-server:9.0.2'));
  assert.ok(!doc.includes('not deployed / not verified'));
});
