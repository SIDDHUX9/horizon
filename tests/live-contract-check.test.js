import test from 'node:test';
import assert from 'node:assert/strict';
import { runLiveContractCheck } from '../scripts/verify-live-contract.js';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

test('runLiveContractCheck validates RPC runtime, GraphQL v4 ContractDeploy, and proof server', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'horizon-live-check-'));
  const recPath = path.join(tmpDir, 'deployed-contract.json');
  const addr = 'a'.repeat(64);
  const tx = 'b'.repeat(64);
  fs.writeFileSync(
    recPath,
    JSON.stringify({
      network: 'preview',
      deploymentStatus: 'confirmed',
      verifiedOnChain: true,
      contractAddress: `0x${addr}`,
      deployTxHash: `0x${tx}`,
    })
  );

  const mockFetch = async (url) => {
    if (String(url).includes('rpc.')) {
      return new Response(JSON.stringify({ result: { specVersion: 2001100 } }), { status: 200 });
    }
    if (String(url).includes('/health')) {
      return new Response('OK', { status: 200 });
    }
    return new Response(
      JSON.stringify({
        data: {
          block: { height: 327700, protocolVersion: 2001100 },
          contractAction: {
            address: addr,
            __typename: 'ContractDeploy',
            transaction: { hash: tx, block: { height: 327615, hash: 'c'.repeat(64) } },
          },
        },
      }),
      { status: 200 }
    );
  };

  try {
    const res = await runLiveContractCheck({ recordPath: recPath, fetchImpl: mockFetch });
    assert.equal(res.runtimeSpecVersion, 2001100);
    assert.equal(res.indexerHeight, 327700);
    assert.equal(res.deployBlockHeight, 327615);
    assert.equal(res.contractVerifiedOnChain, true);
    assert.equal(res.proofServerOnline, true);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
