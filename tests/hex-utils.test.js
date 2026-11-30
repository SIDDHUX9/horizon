import test from 'node:test';
import assert from 'node:assert/strict';
import {
  stripHexPrefix,
  ensureHexPrefix,
  isValidHexLength,
  bytesEqualConstantTime,
} from '../src/services/hexUtils.js';

test('hexUtils normalizes prefixes and validates fixed byte lengths', () => {
  assert.equal(stripHexPrefix('  0xABCD  '), 'abcd');
  assert.equal(ensureHexPrefix('ABCD'), '0xabcd');
  assert.equal(isValidHexLength('0x' + 'ab'.repeat(32), 32), true);
  assert.equal(isValidHexLength('0x' + 'ab'.repeat(31), 32), false);
  assert.equal(isValidHexLength('0xzz', 1), false);
});

test('bytesEqualConstantTime compares byte arrays without length/value mismatches', () => {
  assert.equal(bytesEqualConstantTime(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2, 3])), true);
  assert.equal(bytesEqualConstantTime(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2, 4])), false);
  assert.equal(bytesEqualConstantTime(new Uint8Array([1, 2]), new Uint8Array([1, 2, 3])), false);
});
