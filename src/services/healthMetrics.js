import { calculateTotalDue } from './loanMath.js';

/**
 * Evaluates loan collateral coverage health factors and portfolio risk distribution.
 */

export function computeLoanHealthFactor(loan, currentTimeSeconds = 0n) {
  const principal = BigInt(loan?.loan_amount ?? loan?.principal ?? 0);
  const collateral = BigInt(loan?.collateral_locked ?? loan?.collateral ?? 0);
  const totalDue = calculateTotalDue(principal, loan?.interest_rate_bps ?? 0);
  const repaid = BigInt(loan?.total_repaid ?? 0);
  const remaining = totalDue > repaid ? totalDue - repaid : 0n;
  const isOverdue =
    loan?.status === 'ACTIVE' &&
    BigInt(loan?.due_date ?? 0) > 0n &&
    BigInt(currentTimeSeconds) > BigInt(loan.due_date);

  if (remaining === 0n) {
    return { ratioPct: 999, status: 'Settled', isOverdue: false };
  }
  const ratioPct = Number((collateral * 10000n) / remaining) / 100;
  let status = 'Healthy';
  if (isOverdue) status = 'Liquidatable';
  else if (ratioPct < 115) status = 'At Risk';
  else if (ratioPct < 135) status = 'Watch';

  return { ratioPct, status, isOverdue };
}

export function classifyBorrowerRiskBand(dtiBps, collateralRatioBps) {
  const dti = Number(dtiBps ?? 0);
  const cr = Number(collateralRatioBps ?? 0);
  if (dti <= 2500 && cr >= 17500) return 'Prime';
  if (dti <= 4000 && cr >= 14000) return 'Standard';
  return 'Elevated';
}

export function summarizeSystemHealth(loans = [], currentTimeSeconds = 0n) {
  const active = loans.filter((l) => l.status === 'ACTIVE');
  let liquidatable = 0;
  let healthy = 0;
  for (const loan of active) {
    const h = computeLoanHealthFactor(loan, currentTimeSeconds);
    if (h.isOverdue) liquidatable += 1;
    else healthy += 1;
  }
  return {
    activeCount: active.length,
    healthyCount: healthy,
    liquidatableCount: liquidatable,
  };
}
