import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidMidnightAddress,
  createAddressBook,
} from '../src/services/addressBook.js';

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, v),
  };
}

test('isValidMidnightAddress validates Bech32m Midnight addresses and 64-hex keys', () => {
  assert.equal(
    isValidMidnightAddress('mn_addr_preview1dpdjxhrs6sd3tt8wf8nlvhh9rlnjffjg6zgw75qxrehh6s0zx9tsvmkqkg'),
    true
  );
  assert.equal(isValidMidnightAddress('0x' + 'a'.repeat(64)), true);
  assert.equal(isValidMidnightAddress('not-an-address'), false);
});

test('addressBook stores, resolves, and removes counterparty labels cleanly', () => {
  const book = createAddressBook(makeMemoryStorage());
  const addr = 'mn_addr_preview1dpdjxhrs6sd3tt8wf8nlvhh9rlnjffjg6zgw75qxrehh6s0zx9tsvmkqkg';
  book.save(addr, 'Treasury Preview Wallet');
  assert.equal(book.resolve(addr.toUpperCase()), 'Treasury Preview Wallet');
  assert.equal(book.list().length, 1);

  book.remove(addr);
  assert.equal(book.resolve(addr), null);
});
