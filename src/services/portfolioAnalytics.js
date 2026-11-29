import { calculateTotalDue } from './loanMath.js';

/**
 * Pure portfolio and risk analytics over decoded on-chain LendingPool, Loan,
 * and RepaymentEvent records.
 */

export function computePoolUtilization(pool, loans = []) {
  const available = BigInt(pool?.pool_liquidity ?? 0);
  const lentOut = loans
    .filter((l) => l.pool_id === pool.pool_id && l.status === 'ACTIVE')
    .reduce((acc, l) => acc + BigInt(l.loan_amount ?? l.principal ?? 0), 0n);
  const committed = available + lentOut;
  const utilizationPct = committed > 0n ? Number((lentOut * 10000n) / committed) / 100 : 0;
  return {
    availableLiquidity: available,
    activePrincipal: lentOut,
    totalCommitted: committed,
    utilizationPct,
  };
}

export function calculateProtocolMetrics(pools = [], loans = [], repayments = []) {
  const totalLiquidity = pools.reduce((sum, p) => sum + BigInt(p.pool_liquidity ?? 0), 0n);
  const activeLoans = loans.filter((l) => l.status === 'ACTIVE');
  const repaidLoans = loans.filter((l) => l.status === 'REPAID');
  const liquidatedLoans = loans.filter((l) => l.status === 'LIQUIDATED');

  const activePrincipal = activeLoans.reduce(
    (sum, l) => sum + BigInt(l.loan_amount ?? l.principal ?? 0),
    0n
  );
  const totalCollateralLocked = activeLoans.reduce(
    (sum, l) => sum + BigInt(l.collateral_locked ?? l.collateral ?? 0),
    0n
  );
  const totalRepaidVolume = repayments.reduce((sum, r) => sum + BigInt(r.amount ?? 0), 0n);

  const weightedBpsNumerator = activeLoans.reduce(
    (sum, l) =>
      sum + BigInt(l.loan_amount ?? l.principal ?? 0) * BigInt(l.interest_rate_bps ?? 0),
    0n
  );
  const weightedAvgAprBps =
    activePrincipal > 0n ? Number(weightedBpsNumerator / activePrincipal) : 0;

  const collateralCoverageRatioPct =
    activePrincipal > 0n ? Number((totalCollateralLocked * 10000n) / activePrincipal) / 100 : 0;

  const outstandingDebt = activeLoans.reduce((sum, l) => {
    const due = calculateTotalDue(l.loan_amount ?? l.principal, l.interest_rate_bps);
    const repaid = BigInt(l.total_repaid ?? 0);
    return sum + (due > repaid ? due - repaid : 0n);
  }, 0n);

  return {
    poolCount: pools.length,
    totalLiquidity,
    activeLoanCount: activeLoans.length,
    repaidLoanCount: repaidLoans.length,
    liquidatedLoanCount: liquidatedLoans.length,
    activePrincipal,
    totalCollateralLocked,
    totalRepaidVolume,
    outstandingDebt,
    weightedAvgAprBps,
    collateralCoverageRatioPct,
  };
}

export function rankPoolsByYield(pools = []) {
  return [...pools].sort((a, b) => {
    if (b.interest_rate_bps !== a.interest_rate_bps) {
      return b.interest_rate_bps - a.interest_rate_bps;
    }
    return BigInt(b.pool_liquidity ?? 0) > BigInt(a.pool_liquidity ?? 0) ? 1 : -1;
  });
}

export function findLiquidatableLoans(loans = [], currentTimeSeconds = 0n) {
  const now = BigInt(currentTimeSeconds);
  return loans.filter(
    (loan) => loan.status === 'ACTIVE' && BigInt(loan.due_date ?? 0) > 0n && now > BigInt(loan.due_date)
  );
}
