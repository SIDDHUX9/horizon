import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(dir, '..');

test('EditorialLandingPage includes The Proof Lifecycle section backed by local artwork asset', () => {
  const landing = fs.readFileSync(path.join(root, 'src/components/EditorialLandingPage.tsx'), 'utf8');
  assert.match(landing, /THE PROOF LIFECYCLE/);
  assert.match(landing, /Settled in/);
  assert.match(landing, /\/lifecycle-horizon\.jpg/);
  assert.equal(fs.existsSync(path.join(root, 'public/lifecycle-horizon.jpg')), true);
});

test('EditorialLandingPage footer omits Discord and links deployed contract, GitHub, and X', () => {
  const landing = fs.readFileSync(path.join(root, 'src/components/EditorialLandingPage.tsx'), 'utf8');
  assert.equal(/discord/i.test(landing), false);
  assert.ok(landing.includes('https://github.com/siddhux9/horizon'));
  assert.ok(landing.includes('https://x.com/siddhu_3116'));
  assert.ok(landing.includes('explorerContractUrl(deployedContractAddress)'));
});
