import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatNight,
  formatBps,
  truncateHex,
  formatDurationSeconds,
  formatUsd,
} from '../src/services/formatters.js';

test('formatNight formats BigInt and numeric token balances', () => {
  assert.equal(formatNight(150000n), '150,000 NIGHT');
  assert.equal(formatNight(0n), '0 NIGHT');
  assert.equal(formatNight(2500), '2,500 NIGHT');
});

test('formatBps formats basis points as fixed 2-decimal percentages', () => {
  assert.equal(formatBps(850), '8.50%');
  assert.equal(formatBps(15000), '150.00%');
  assert.equal(formatBps(0), '0.00%');
});

test('truncateHex abbreviates long hashes and preserves short strings', () => {
  const full = '0x1216e9fb54abc8315ffa398dcf14146b4b4badbd52154c49c7b4e95d3a0cac7c';
  assert.equal(truncateHex(full, 8, 6), '0x1216e9...0cac7c');
  assert.equal(truncateHex('short'), 'short');
  assert.equal(truncateHex(''), '');
});

test('formatDurationSeconds renders compact human-readable durations', () => {
  assert.equal(formatDurationSeconds(45), '45s');
  assert.equal(formatDurationSeconds(1800), '30m');
  assert.equal(formatDurationSeconds(7200), '2h');
  assert.equal(formatDurationSeconds(86400), '1 day');
  assert.equal(formatDurationSeconds(2592000), '30 days');
});

test('formatUsd formats currency values cleanly', () => {
  assert.equal(formatUsd(95000), '$95,000');
  assert.equal(formatUsd(0n), '$0');
});
