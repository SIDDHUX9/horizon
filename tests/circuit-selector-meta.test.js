import test from 'node:test';
import assert from 'node:assert/strict';
import { getHorizonCircuitMeta, listHorizonCircuits } from '../src/services/circuitSelectorMeta.js';

test('listHorizonCircuits enumerates all 5 exported Compact circuits', () => {
  const circuits = listHorizonCircuits();
  assert.deepEqual(circuits, [
    'submitFinancialSnapshot',
    'createLendingPool',
    'requestLoan',
    'repayLoan',
    'liquidate',
  ]);
});

test('getHorizonCircuitMeta returns circuit metadata or null on unknown key', () => {
  const meta = getHorizonCircuitMeta('requestLoan');
  assert.ok(meta);
  assert.equal(meta.role, 'ZK Underwriting');
  assert.ok(meta.ledgerTargets.includes('loans'));
  assert.equal(getHorizonCircuitMeta('unknownCircuit'), null);
});
