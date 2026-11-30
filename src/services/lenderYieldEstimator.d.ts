export interface PoolYieldInput {
  readonly totalDeposited: bigint | number | string;
  readonly totalLent: bigint | number | string;
  readonly interestRateBps: number;
  readonly termDurationSeconds: bigint | number | string;
}

export interface PoolYieldProjection {
  readonly utilizationBps: number;
  readonly projectedTermInterest: bigint;
  readonly effectiveAnnualAprBps: number;
  readonly effectiveApyPct: number;
}

export function estimatePoolYieldProjection(input: PoolYieldInput): PoolYieldProjection;
