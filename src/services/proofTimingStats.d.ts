export declare function recordProofLatency(circuit: string, durationMs: number, ok?: boolean): void;
export declare function clearProofLatencySamples(): void;
export declare function getProofLatencySummary(circuitFilter?: string | null): {
  count: number;
  avgMs: number;
  p95Ms: number;
  successRatePct: number;
};
