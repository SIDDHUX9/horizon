export interface ZkirMetrics {
  instructionCount: number;
  opCounts: Record<string, number>;
  complexityTier: string;
  recommendedTimeoutMs: number;
  recommendedTtlSeconds: number;
}

export interface CircuitProofProfile {
  circuitName: string;
  instructionCount: number;
  estimatedProofSeconds: number;
  recommendedDustMarginSpecks: bigint;
}

export declare function parseZkirMetrics(zkirJsonText: string | Record<string, unknown>): ZkirMetrics;
export declare function estimateCircuitProofProfile(
  circuitName: string,
  instructionCount?: number
): CircuitProofProfile;
