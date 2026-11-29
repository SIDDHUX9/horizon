import test from 'node:test';
import assert from 'node:assert/strict';
import { createTxHistoryStore } from '../src/services/txHistoryStore.js';

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, v),
  };
}

test('txHistoryStore persists, deduplicates by txId, filters by contract, and updates confirmation status', () => {
  const store = createTxHistoryStore(makeMemoryStorage());
  store.add({ txId: 'tx_1', circuit: 'createLendingPool', contractAddress: '0x' + 'a'.repeat(64) });
  store.add({ txId: 'tx_2', circuit: 'requestLoan', contractAddress: 'b'.repeat(64) });
  store.add({ txId: 'tx_1', circuit: 'createLendingPool', contractAddress: 'a'.repeat(64) });

  assert.equal(store.list().length, 2);
  assert.equal(store.list('a'.repeat(64)).length, 1);

  store.updateStatus('tx_1', 'confirmed', 327900);
  const updated = store.list('a'.repeat(64))[0];
  assert.equal(updated.status, 'confirmed');
  assert.equal(updated.blockHeight, 327900);

  store.clear();
  assert.equal(store.list().length, 0);
});
