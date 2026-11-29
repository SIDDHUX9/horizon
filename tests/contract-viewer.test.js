import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(dir, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('contract viewer reads the real Compact source, ZKIR, d.ts, and manifest at build time', () => {
  const viewer = read('src/components/ContractCodeViewer.tsx');
  assert.ok(viewer.includes("import compactSource from '../contracts/horizon.compact?raw';"));
  assert.ok(viewer.includes("import dtsSource from '../contracts/compiled/contract/index.d.ts?raw';"));
  assert.ok(viewer.includes("import manifestRaw from '../contracts/compiled/compiler/contract-manifest.json?raw';"));
  assert.ok(viewer.includes("import requestLoanZkir from '../contracts/compiled/zkir/requestLoan.zkir?raw';"));
  assert.ok(!viewer.includes('const compactSource = `pragma language_version'));
  assert.ok(!viewer.includes('Toolchain: Compact 0.34.0'));
  assert.ok(viewer.includes('{activeContent}'));
});
