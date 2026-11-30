import test from 'node:test';
import assert from 'node:assert/strict';
import { filterExplorerTransactions, paginateList } from '../src/services/txExplorerFilter.js';

const TXS = [
  { tx_hash: '0xaaa1', circuit: 'createLendingPool', caller: '0xalice' },
  { tx_hash: '0xbbb2', circuit: 'requestLoan', caller: '0xbob' },
  { tx_hash: '0xccc3', circuit: 'repayLoan', caller: '0xbob' },
];

test('filterExplorerTransactions filters by circuit name and search term', () => {
  assert.equal(filterExplorerTransactions(TXS, { circuitFilter: 'requestLoan' }).length, 1);
  assert.equal(filterExplorerTransactions(TXS, { searchQuery: 'bob' }).length, 2);
  assert.equal(filterExplorerTransactions(TXS, { circuitFilter: 'repayLoan', searchQuery: 'bob' }).length, 1);
});

test('paginateList slices arrays and clamps out-of-range page numbers', () => {
  const page = paginateList(TXS, 5, 2);
  assert.equal(page.totalPages, 2);
  assert.equal(page.currentPage, 2);
  assert.equal(page.items.length, 1);
  assert.equal(page.items[0].tx_hash, '0xccc3');
});
