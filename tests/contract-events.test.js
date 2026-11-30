import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeIndexerActions,
  filterActionsByType,
  summarizeTimelineStats,
} from '../src/services/contractEvents.js';

const ADDR = 'a'.repeat(64);
const TX1 = 'b'.repeat(64);
const TX2 = 'c'.repeat(64);

test('normalizeIndexerActions parses, normalizes, and sorts by descending block height', () => {
  const normalized = normalizeIndexerActions([
    {
      address: `0x${ADDR}`,
      __typename: 'ContractDeploy',
      transaction: { hash: `0x${TX1}`, block: { height: 327615, timestamp: 1795983858002 } },
    },
    {
      address: ADDR,
      __typename: 'ContractCall',
      entryPoint: 'createLendingPool',
      transaction: { hash: TX2, block: { height: 327700, timestamp: 1795984000000 } },
    },
  ]);

  assert.equal(normalized.length, 2);
  assert.equal(normalized[0].blockHeight, 327700);
  assert.equal(normalized[0].entryPoint, 'createLendingPool');
  assert.equal(normalized[1].entryPoint, 'constructor');

  assert.equal(filterActionsByType(normalized, 'ContractDeploy').length, 1);
  const stats = summarizeTimelineStats(normalized);
  assert.equal(stats.total, 2);
  assert.equal(stats.minBlock, 327615);
  assert.equal(stats.maxBlock, 327700);
});
