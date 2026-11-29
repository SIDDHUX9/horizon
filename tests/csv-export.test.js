import { test } from 'node:test';
import assert from 'node:assert/strict';
import { serializeRowsToCsv } from '../src/services/csvExport.js';

test('serializeRowsToCsv escapes quotes, commas, newlines, and BigInt values per RFC-4180', () => {
  const csv = serializeRowsToCsv(
    [
      { key: 'tx_hash', label: 'Transaction Hash' },
      { key: 'circuit', label: 'Circuit' },
      { key: 'amount', label: 'Amount' },
    ],
    [
      { tx_hash: '0xabc', circuit: 'requestLoan, "ZK"', amount: 40000n },
      { tx_hash: '0xdef', circuit: 'repay\nLoan', amount: null },
    ]
  );

  const lines = csv.split('\r\n');
  assert.equal(lines[0], 'Transaction Hash,Circuit,Amount');
  assert.equal(lines[1], '0xabc,"requestLoan, ""ZK""",40000');
  assert.equal(lines[2], '0xdef,"repay\nLoan",');
});
