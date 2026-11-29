import type { LendingPool, Loan, RepaymentEvent } from '../types/horizon';

export interface PoolUtilization {
  availableLiquidity: bigint;
  activePrincipal: bigint;
  totalCommitted: bigint;
  utilizationPct: number;
}

export interface ProtocolMetrics {
  poolCount: number;
  totalLiquidity: bigint;
  activeLoanCount: number;
  repaidLoanCount: number;
  liquidatedLoanCount: number;
  activePrincipal: bigint;
  totalCollateralLocked: bigint;
  totalRepaidVolume: bigint;
  outstandingDebt: bigint;
  weightedAvgAprBps: number;
  collateralCoverageRatioPct: number;
}

export declare function computePoolUtilization(pool: LendingPool, loans?: Loan[]): PoolUtilization;
export declare function calculateProtocolMetrics(
  pools?: LendingPool[],
  loans?: Loan[],
  repayments?: RepaymentEvent[]
): ProtocolMetrics;
export declare function rankPoolsByYield(pools?: LendingPool[]): LendingPool[];
export declare function findLiquidatableLoans(loans?: Loan[], currentTimeSeconds?: bigint): Loan[];
