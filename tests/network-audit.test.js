import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createNetworkWireAuditor, scanForSensitiveTokens } from '../src/services/networkAudit.js';

test('network wire auditor records real request/response sizes and detects secret leaks', async () => {
  const auditor = createNetworkWireAuditor();
  auditor.registerSensitiveToken('actual_income', '95000');
  auditor.registerSensitiveToken('salt', 'deadbeefcafebabe1234567890abcdef');

  const fakeFetch = auditor.wrapFetch(async (_url, init) => {
    const body = JSON.stringify({ ok: true, echoed: Boolean(init?.body) });
    return new Response(body, { status: 200, headers: { 'content-type': 'application/json' } });
  });

  // Safe request (only public commitment hash)
  await fakeFetch('https://indexer.example/api/v1/tx', {
    method: 'POST',
    body: JSON.stringify({ commitment: '0x1111222233334444' }),
  });

  // Unsafe request leaking raw income
  await fakeFetch('https://indexer.example/api/v1/leak', {
    method: 'POST',
    body: JSON.stringify({ income: '95000' }),
  });

  const events = auditor.getEvents();
  assert.equal(events.length, 2);

  // Most recent first
  assert.equal(events[0].sensitiveLeakDetected, true);
  assert.deepEqual(events[0].leakedLabels, ['actual_income']);
  assert.ok(events[0].requestBytes > 0);
  assert.ok(events[0].responseBytes > 0);

  assert.equal(events[1].sensitiveLeakDetected, false);
  assert.deepEqual(events[1].leakedLabels, []);
});

test('scanForSensitiveTokens ignores short trivial values to avoid false positives', () => {
  const matches = scanForSensitiveTokens('{"status":200,"count":1}', [
    { label: 'tiny', value: '1' },
    { label: 'income', value: '85000' },
  ]);
  assert.deepEqual(matches, []);
});
