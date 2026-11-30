/**
 * Filtering and sorting utilities for Horizon LendingPool discovery.
 */

export function filterEligiblePools(
  pools = [],
  { minLiquidity = 0n, maxAprBps = null, maxCollateralFloorBps = null, minDtiCeilingBps = null } = {}
) {
  const minLiq = BigInt(minLiquidity ?? 0);
  return pools.filter((pool) => {
    if (BigInt(pool.pool_liquidity ?? 0) < minLiq) return false;
    if (maxAprBps !== null && Number(pool.interest_rate_bps) > Number(maxAprBps)) return false;
    if (
      maxCollateralFloorBps !== null &&
      Number(pool.min_collateral_ratio_bps) > Number(maxCollateralFloorBps)
    ) {
      return false;
    }
    if (
      minDtiCeilingBps !== null &&
      Number(pool.max_debt_to_income_bps) < Number(minDtiCeilingBps)
    ) {
      return false;
    }
    return true;
  });
}

export function sortPoolsByMetric(pools = [], metric = 'liquidity') {
  const copy = [...pools];
  if (metric === 'apr-asc') {
    return copy.sort((a, b) => Number(a.interest_rate_bps) - Number(b.interest_rate_bps));
  }
  if (metric === 'apr-desc') {
    return copy.sort((a, b) => Number(b.interest_rate_bps) - Number(a.interest_rate_bps));
  }
  if (metric === 'term-desc') {
    return copy.sort((a, b) =>
      BigInt(b.term_duration ?? 0) > BigInt(a.term_duration ?? 0) ? 1 : -1
    );
  }
  return copy.sort((a, b) =>
    BigInt(b.pool_liquidity ?? 0) > BigInt(a.pool_liquidity ?? 0) ? 1 : -1
  );
}
