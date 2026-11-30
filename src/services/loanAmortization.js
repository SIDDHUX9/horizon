import { calculateTotalDue } from './loanMath.js';

/**
 * Computes accrued interest, installment breakdown schedules, and payoff savings
 * using integer BigInt arithmetic consistent with Compact circuit bounds.
 */

export function computeAccruedInterest(principal, interestRateBps, elapsedSeconds, termSeconds) {
  const p = BigInt(principal ?? 0);
  const bps = BigInt(interestRateBps ?? 0);
  const totalInterest = (p * bps) / 10000n;
  const term = BigInt(termSeconds ?? 0);
  const elapsed = BigInt(elapsedSeconds ?? 0);
  if (term <= 0n || elapsed <= 0n) return 0n;
  if (elapsed >= term) return totalInterest;
  return (totalInterest * elapsed) / term;
}

export function buildRepaymentSchedule({
  principal,
  interestRateBps,
  alreadyRepaid = 0n,
  installments = 3,
}) {
  const totalDue = calculateTotalDue(principal, interestRateBps);
  const repaid = BigInt(alreadyRepaid ?? 0);
  const remaining = totalDue > repaid ? totalDue - repaid : 0n;
  const count = Math.max(1, Math.floor(Number(installments) || 1));
  if (remaining === 0n) {
    return Array.from({ length: count }, (_, idx) => ({
      tranche: idx + 1,
      amount: 0n,
      cumulativeAfter: totalDue,
    }));
  }

  const base = remaining / BigInt(count);
  const rem = remaining % BigInt(count);
  let cumulative = repaid;
  return Array.from({ length: count }, (_, idx) => {
    const amount = base + (idx === count - 1 ? rem : 0n);
    cumulative += amount;
    return {
      tranche: idx + 1,
      amount,
      cumulativeAfter: cumulative,
    };
  });
}

export function estimatePayoffSavings(principal, interestRateBps, totalRepaid = 0n) {
  const totalDue = calculateTotalDue(principal, interestRateBps);
  const repaid = BigInt(totalRepaid ?? 0);
  const remainingToPayoff = totalDue > repaid ? totalDue - repaid : 0n;
  const principalBig = BigInt(principal ?? 0);
  const interestComponent = totalDue > principalBig ? totalDue - principalBig : 0n;
  return {
    totalDue,
    remainingToPayoff,
    interestComponent,
    cleared: remainingToPayoff === 0n,
  };
}
