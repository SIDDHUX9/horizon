import test from 'node:test';
import assert from 'node:assert/strict';
import { generateBlindingSaltHex, isValidBlindingSalt } from '../src/services/saltGenerator.js';

test('generateBlindingSaltHex yields non-zero 64-hex 32-byte salts', () => {
  const a = generateBlindingSaltHex();
  const b = generateBlindingSaltHex();
  assert.equal(isValidBlindingSalt(a), true);
  assert.equal(isValidBlindingSalt(b), true);
  assert.notEqual(a, b);
  assert.equal(isValidBlindingSalt('0'.repeat(64)), false);
  assert.equal(isValidBlindingSalt('1234'), false);
});
