const CATEGORY_PATTERNS = [
  {
    category: 'proof-server-unreachable',
    pattern: /ECONNREFUSED.*6300|proof[- ]?server|failed to fetch.*6300/i,
    hint: 'Start the Docker Proof Server on http://127.0.0.1:6300 before submitting live ZK proofs.',
  },
  {
    category: 'leveldb-locked',
    pattern: /leveldb|abstract-level|lock held|database is closed/i,
    hint: 'Close duplicate browser tabs sharing the local private-state store or reload cleanly.',
  },
  {
    category: 'network-timeout',
    pattern: /timeout|timed out|aborted|networkerror|enotfound/i,
    hint: 'Verify connectivity to Preview RPC and Midnight Indexer v4 endpoints and retry.',
  },
];

/**
 * Classifies secondary infrastructure errors (proof server, LevelDB, network timeout)
 * and returns a concise recovery action.
 */
export function classifyInfrastructureError(message) {
  const text = typeof message === 'string' ? message : '';
  for (const entry of CATEGORY_PATTERNS) {
    if (entry.pattern.test(text)) {
      return { category: entry.category, hint: entry.hint };
    }
  }
  return { category: 'unknown', hint: null };
}
