import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computePoolUtilization,
  calculateProtocolMetrics,
  rankPoolsByYield,
  findLiquidatableLoans,
} from '../src/services/portfolioAnalytics.js';

const POOL_A = {
  pool_id: 'pool_a',
  pool_liquidity: 60_000n,
  interest_rate_bps: 750,
  min_income: 50_000n,
  max_debt_to_income_bps: 4000,
  min_collateral_ratio_bps: 15000,
  term_duration: 2_592_000n,
};

const POOL_B = {
  pool_id: 'pool_b',
  pool_liquidity: 100_000n,
  interest_rate_bps: 950,
  min_income: 60_000n,
  max_debt_to_income_bps: 3500,
  min_collateral_ratio_bps: 16000,
  term_duration: 2_592_000n,
};

const LOANS = [
  {
    loan_id: 'loan_1',
    pool_id: 'pool_a',
    loan_amount: 40_000n,
    collateral_locked: 60_000n,
    interest_rate_bps: 750,
    total_repaid: 10_000n,
    due_date: 1000n,
    status: 'ACTIVE',
  },
  {
    loan_id: 'loan_2',
    pool_id: 'pool_b',
    loan_amount: 20_000n,
    collateral_locked: 30_000n,
    interest_rate_bps: 950,
    total_repaid: 21_900n,
    due_date: 500n,
    status: 'REPAID',
  },
];

test('computePoolUtilization measures available vs active lent principal', () => {
  const util = computePoolUtilization(POOL_A, LOANS);
  assert.equal(util.availableLiquidity, 60_000n);
  assert.equal(util.activePrincipal, 40_000n);
  assert.equal(util.totalCommitted, 100_000n);
  assert.equal(util.utilizationPct, 40);
});

test('calculateProtocolMetrics aggregates TVL, weighted APR, coverage, and outstanding debt', () => {
  const metrics = calculateProtocolMetrics([POOL_A, POOL_B], LOANS, [{ amount: 10_000n }]);
  assert.equal(metrics.poolCount, 2);
  assert.equal(metrics.totalLiquidity, 160_000n);
  assert.equal(metrics.activeLoanCount, 1);
  assert.equal(metrics.repaidLoanCount, 1);
  assert.equal(metrics.activePrincipal, 40_000n);
  assert.equal(metrics.totalCollateralLocked, 60_000n);
  assert.equal(metrics.weightedAvgAprBps, 750);
  assert.equal(metrics.collateralCoverageRatioPct, 150);
  assert.equal(metrics.outstandingDebt, 33_000n);
});

test('rankPoolsByYield sorts descending by APR and then liquidity', () => {
  const ranked = rankPoolsByYield([POOL_A, POOL_B]);
  assert.equal(ranked[0].pool_id, 'pool_b');
});

test('findLiquidatableLoans returns only expired ACTIVE loans strictly past due_date', () => {
  assert.equal(findLiquidatableLoans(LOANS, 1000n).length, 0);
  const due = findLiquidatableLoans(LOANS, 1001n);
  assert.equal(due.length, 1);
  assert.equal(due[0].loan_id, 'loan_1');
});
