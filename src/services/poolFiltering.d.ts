import type { LendingPool } from '../types/horizon';

export declare function filterEligiblePools(
  pools?: LendingPool[],
  criteria?: {
    minLiquidity?: bigint;
    maxAprBps?: number | null;
    maxCollateralFloorBps?: number | null;
    minDtiCeilingBps?: number | null;
  }
): LendingPool[];

export declare function sortPoolsByMetric(
  pools?: LendingPool[],
  metric?: 'liquidity' | 'apr-asc' | 'apr-desc' | 'term-desc'
): LendingPool[];
