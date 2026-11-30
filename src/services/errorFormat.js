/**
 * Unwraps nested Error.cause chains, Midnight.js ProviderFailedError wrappers,
 * AggregateErrors, and Lace DAppConnectorAPIError objects ({ code, reason, type })
 * into a concise diagnostic string without exposing raw tx hex blobs.
 */

import { classifyInfrastructureError } from './errorRecoveryHints.js';

const PROVIDER_BOILERPLATE_RE = /rejected the transaction.*read the provider's own logs/i;
const PLACEHOLDER_NODE_RE = /^(object:\s*)?\[object [^\]]+\]$/i;
const INSUFFICIENT_FUNDS_RE = /InsufficientFunds|insufficient\s+(funds|dust|balance)|not enough.*(dust|night|fee)/i;
const USER_REJECTED_RE = /\[Rejected\]|user rejected|cancelled by user|declined/i;
const PROTOCOL_V0_MISMATCH_RE = /protocol version 0|built for another one has to be built again/i;

function extractNodeSummary(node) {
  if (node == null) return '';
  if (typeof node === 'string') return node.trim();
  if (typeof node !== 'object') return String(node);

  const code = typeof node.code === 'string' ? node.code.trim() : '';
  const reason = typeof node.reason === 'string' ? node.reason.trim() : '';
  const rawMessage = typeof node.message === 'string' ? node.message.trim() : '';
  const message = rawMessage.replace(/^Error:\s*/i, '').trim();
  const name = typeof node.name === 'string' ? node.name.trim() : '';

  const parts = [];
  if (code) parts.push(`[${code}]`);
  if (reason) {
    parts.push(reason);
  } else if (message) {
    parts.push(message);
  } else if (name && name !== 'Error') {
    parts.push(name);
  }

  const combined = parts.join(' ').trim();
  return PLACEHOLDER_NODE_RE.test(combined) ? '' : combined;
}

/**
 * Extracts a clear, ordered list of non-redundant messages across `.cause` links
 * and `AggregateError.errors`.
 */
export function collectErrorChain(err, maxDepth = 8) {
  const seen = new Set();
  const messages = [];
  const queue = [{ node: err, depth: 0 }];

  while (queue.length > 0) {
    const { node, depth } = queue.shift();
    if (node == null || depth > maxDepth) continue;
    if (typeof node === 'object') {
      if (seen.has(node)) continue;
      seen.add(node);
    }

    const summary = extractNodeSummary(node);
    if (summary && !messages.includes(summary)) {
      messages.push(summary);
    }

    if (typeof node === 'object') {
      if (node.cause !== undefined) {
        queue.push({ node: node.cause, depth: depth + 1 });
      }
      if (Array.isArray(node.errors)) {
        for (const subErr of node.errors.slice(0, 5)) {
          queue.push({ node: subErr, depth: depth + 1 });
        }
      }
    }
  }

  return messages;
}

/**
 * Formats an error thrown by Midnight.js or a DApp Connector wallet into an
 * actionable single message surfacing inner causes and APIError code/reason.
 */
export function formatProviderError(err, fallback = 'Transaction provider rejected the request.') {
  const chain = collectErrorChain(err);
  if (chain.length === 0) return fallback;

  // Drop generic Midnight.js ProviderFailedError wrapper text whenever a deeper
  // provider cause exists so users see the actionable underlying failure first.
  const meaningful = chain.filter((entry) => !PROVIDER_BOILERPLATE_RE.test(entry));
  const selected = meaningful.length > 0 ? meaningful : chain;
  const combined = selected.join(' -> ');

  if (PROTOCOL_V0_MISMATCH_RE.test(combined)) {
    return `${combined} (Preview runs Ledger v9 epoch 2001100 while this Lace extension reported protocol version 0. Update/resync Lace, or deploy headlessly via "npm run deploy:live" with MIDNIGHT_MNEMONIC in .env.)`;
  }
  if (INSUFFICIENT_FUNDS_RE.test(combined)) {
    return `${combined} (Ensure your connected Midnight Lace Preview wallet holds unlocked tDUST/tNIGHT for fees.)`;
  }
  if (USER_REJECTED_RE.test(combined)) {
    return `${combined} (Transaction approval was declined in Lace.)`;
  }
  return combined;
}

/**
 * Formats an error and appends secondary infrastructure recovery guidance
 * (proof server :6300, LevelDB lock, network timeout) when applicable.
 */
export function formatProviderErrorWithHint(err, fallback = 'Transaction provider rejected the request.') {
  const formatted = formatProviderError(err, fallback);
  const infra = classifyInfrastructureError(formatted);
  return infra.hint ? `${formatted} (${infra.hint})` : formatted;
}
