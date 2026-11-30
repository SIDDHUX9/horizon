import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { inspectContractState } from '../scripts/inspect-state.js';

test('inspectContractState queries GraphQL v4 contractAction state and byte size', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'horizon-inspect-'));
  const recPath = path.join(tmpDir, 'deployed-contract.json');
  const addr = 'd'.repeat(64);
  const tx = 'e'.repeat(64);
  fs.writeFileSync(recPath, JSON.stringify({ network: 'preview', contractAddress: `0x${addr}` }));

  const mockFetch = async () =>
    new Response(
      JSON.stringify({
        data: {
          block: { height: 327850, protocolVersion: 2001100 },
          contractAction: {
            address: addr,
            __typename: 'ContractDeploy',
            state: '0x' + 'ab'.repeat(40),
            transaction: { hash: tx, block: { height: 327615, timestamp: 1795983858002 } },
          },
        },
      }),
      { status: 200 }
    );

  try {
    const res = await inspectContractState({ recordPath: recPath, fetchImpl: mockFetch });
    assert.equal(res.chainHeight, 327850);
    assert.equal(res.latestActionType, 'ContractDeploy');
    assert.equal(res.latestBlockHeight, 327615);
    assert.equal(res.stateHexBytes, 40);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
