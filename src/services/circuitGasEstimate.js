/**
 * Estimates proving complexity, gate counts, and recommended TTL / DUST fee headroom
 * from compiled Midnight ZKIR JSON artifacts.
 */

export function parseZkirMetrics(zkirJsonText) {
  try {
    const parsed = typeof zkirJsonText === 'string' ? JSON.parse(zkirJsonText) : zkirJsonText;
    const instructions = Array.isArray(parsed?.instructions) ? parsed.instructions : [];
    const opCounts = {};
    for (const instr of instructions) {
      const op = String(instr?.op || instr?.[0] || 'unknown');
      opCounts[op] = (opCounts[op] || 0) + 1;
    }
    const instructionCount = instructions.length;
    const complexityTier =
      instructionCount >= 250 ? 'High' : instructionCount >= 80 ? 'Medium' : 'Compact';
    const recommendedTimeoutMs = Math.max(15000, instructionCount * 220);
    const recommendedTtlSeconds = instructionCount >= 200 ? 600 : 300;
    return {
      instructionCount,
      opCounts,
      complexityTier,
      recommendedTimeoutMs,
      recommendedTtlSeconds,
    };
  } catch {
    return {
      instructionCount: 0,
      opCounts: {},
      complexityTier: 'Unknown',
      recommendedTimeoutMs: 30000,
      recommendedTtlSeconds: 300,
    };
  }
}

export function estimateCircuitProofProfile(circuitName, instructionCount = 0) {
  const count = Math.max(0, Number(instructionCount) || 0);
  const weight =
    circuitName === 'requestLoan' || circuitName === 'submitFinancialSnapshot' ? 1.25 : 1;
  const estimatedProofSeconds = Math.max(2, Math.round((count * weight) / 25));
  return {
    circuitName: String(circuitName || ''),
    instructionCount: count,
    estimatedProofSeconds,
    recommendedDustMarginSpecks: BigInt(Math.max(100, count)) * 2_000_000_000n,
  };
}
