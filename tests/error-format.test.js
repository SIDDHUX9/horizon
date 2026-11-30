import test from 'node:test';
import assert from 'node:assert/strict';
import { collectErrorChain, formatProviderError, formatProviderErrorWithHint } from '../src/services/errorFormat.js';

test('formatProviderError unwraps Midnight ProviderFailedError boilerplate to inner cause', () => {
  const leaf = Object.assign(new Error('DAppConnectorAPIError'), {
    type: 'DAppConnectorAPIError',
    code: 'InsufficientFunds',
    reason: 'Insufficient unlocked tDUST for transaction fees',
  });
  const wrapper = new Error(
    "balanceTx rejected the transaction. The provider's own failure is on `cause`, with its message redacted of anything that could carry transaction or witness material; read the provider's own logs for the unredacted detail.",
    { cause: leaf }
  );

  const formatted = formatProviderError(wrapper);
  assert.match(formatted, /InsufficientFunds/);
  assert.match(formatted, /Insufficient unlocked tDUST for transaction fees/);
  assert.match(formatted, /holds unlocked tDUST\/tNIGHT/i);
  assert.doesNotMatch(formatted, /read the provider's own logs/i);
});

test('formatProviderError handles user wallet rejection APIError', () => {
  const rejected = {
    type: 'DAppConnectorAPIError',
    code: 'Rejected',
    reason: 'User declined transaction signing',
  };
  const formatted = formatProviderError(rejected);
  assert.match(formatted, /\[Rejected\] User declined transaction signing/);
  assert.match(formatted, /declined in Lace/i);
});

test('collectErrorChain deduplicates, traverses AggregateError, and stops on cyclic causes', () => {
  const a = new Error('Outer failure');
  const b = new Error('Inner failure', { cause: a });
  a.cause = b;

  const chain = collectErrorChain(a);
  assert.deepEqual(chain, ['Outer failure', 'Inner failure']);

  const agg = new AggregateError(
    [new Error('Endpoint ECONNREFUSED'), new Error('Socket timeout')],
    'All proof endpoints failed'
  );
  const aggChain = collectErrorChain(agg);
  assert.deepEqual(aggChain, [
    'All proof endpoints failed',
    'Endpoint ECONNREFUSED',
    'Socket timeout',
  ]);
});

test('formatProviderError handles nullish and string rejections cleanly', () => {
  assert.equal(formatProviderError(null, 'Custom fallback'), 'Custom fallback');
  assert.equal(formatProviderError('Plain RPC timeout'), 'Plain RPC timeout');
});

test('formatProviderError drops placeholder [object Object] noise and explains protocol v0 mismatch', () => {
  const err = new Error(
    'Error: These bytes are not a transaction of protocol version 0 at stage Unbound — that is the version this wallet is acting at, and a transaction built for another one has to be built again for it.',
    { cause: { message: 'object: [object Object]' } }
  );
  const formatted = formatProviderError(err);
  assert.doesNotMatch(formatted, /\[object Object\]/);
  assert.match(formatted, /npm run deploy:live/);
});

test('formatProviderErrorWithHint appends local proof server recovery guidance', () => {
  const formatted = formatProviderErrorWithHint(new Error('connect ECONNREFUSED 127.0.0.1:6300'));
  assert.match(formatted, /6300/);
});

