import test from 'node:test';
import assert from 'node:assert/strict';
import { probeMidnightEndpoints } from '../scripts/verify-endpoints.js';

test('probeMidnightEndpoints measures RPC, GraphQL, REST, and Proof Server reachability cleanly', async () => {
  const mockFetch = async (url) => {
    if (String(url).includes(':6300')) {
      throw new Error('ECONNREFUSED');
    }
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  };

  const results = await probeMidnightEndpoints({ fetchImpl: mockFetch });
  assert.equal(results.length, 4);
  assert.equal(results[0].ok, true);
  assert.equal(results[1].ok, true);
  assert.equal(results[2].ok, true);
  assert.equal(results[3].ok, false);
  assert.match(results[3].error, /ECONNREFUSED/);
});
