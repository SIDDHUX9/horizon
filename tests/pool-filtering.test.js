import test from 'node:test';
import assert from 'node:assert/strict';
import { filterEligiblePools, sortPoolsByMetric } from '../src/services/poolFiltering.js';

const POOLS = [
  { pool_id: 'p1', pool_liquidity: 50_000n, interest_rate_bps: 900, min_collateral_ratio_bps: 15000, max_debt_to_income_bps: 4000, term_duration: 1000n },
  { pool_id: 'p2', pool_liquidity: 150_000n, interest_rate_bps: 550, min_collateral_ratio_bps: 16000, max_debt_to_income_bps: 3500, term_duration: 2000n },
  { pool_id: 'p3', pool_liquidity: 20_000n, interest_rate_bps: 1200, min_collateral_ratio_bps: 12500, max_debt_to_income_bps: 4500, term_duration: 500n },
];

test('filterEligiblePools filters by liquidity, APR cap, CR floor, and DTI cap', () => {
  const matched = filterEligiblePools(POOLS, {
    minLiquidity: 40_000n,
    maxAprBps: 950,
    maxCollateralFloorBps: 15500,
    minDtiCeilingBps: 3800,
  });
  assert.equal(matched.length, 1);
  assert.equal(matched[0].pool_id, 'p1');
});

test('sortPoolsByMetric sorts by liquidity, APR ascending/descending, and term length', () => {
  assert.equal(sortPoolsByMetric(POOLS, 'apr-asc')[0].pool_id, 'p2');
  assert.equal(sortPoolsByMetric(POOLS, 'apr-desc')[0].pool_id, 'p3');
  assert.equal(sortPoolsByMetric(POOLS, 'liquidity')[0].pool_id, 'p2');
  assert.equal(sortPoolsByMetric(POOLS, 'term-desc')[0].pool_id, 'p2');
});
