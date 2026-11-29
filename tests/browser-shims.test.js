import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(dir, '..');

test('vite.config.ts aliases Node events and assert to browser shims for abstract-level', () => {
  const viteConfig = fs.readFileSync(path.join(root, 'vite.config.ts'), 'utf8');
  assert.ok(viteConfig.includes("events: path.resolve(__dirname, './src/shims/events.ts')"));
  assert.ok(viteConfig.includes("assert: path.resolve(__dirname, './src/shims/assert.ts')"));
  assert.ok(fs.existsSync(path.join(root, 'src/shims/events.ts')));
  assert.ok(fs.existsSync(path.join(root, 'src/shims/assert.ts')));
  assert.ok(fs.existsSync(path.join(root, 'src/shims/polyfills.ts')));
  const mainTsx = fs.readFileSync(path.join(root, 'src/main.tsx'), 'utf8');
  assert.ok(mainTsx.startsWith("import './shims/polyfills';"));
});
