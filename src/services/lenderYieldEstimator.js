const SECONDS_PER_YEAR = 365n * 86400n;
const BPS_DENOM = 10000n;

/**
 * Estimates lending pool yield metrics using BigInt arithmetic matching
 * Compact's fixed-term interest calculation `(principal * aprBps) / 10000`.
 */
export function estimatePoolYieldProjection({
  totalDeposited,
  totalLent,
  interestRateBps,
  termDurationSeconds,
}) {
  const deposited = BigInt(totalDeposited ?? 0n);
  const lent = BigInt(totalLent ?? 0n);
  const aprBps = Number(interestRateBps ?? 0);
  const termSec = BigInt(termDurationSeconds ?? 0n);

  if (deposited <= 0n || aprBps < 0) {
    return {
      utilizationBps: 0,
      projectedTermInterest: 0n,
      effectiveAnnualAprBps: 0,
      effectiveApyPct: 0,
    };
  }

  const utilizationBps = Number((lent * BPS_DENOM) / deposited);
  const projectedTermInterest = (lent * BigInt(Math.round(aprBps))) / BPS_DENOM;

  // Annualize single-term yield proportionally when term duration is positive.
  const periodsPerYear = termSec > 0n ? Number(SECONDS_PER_YEAR) / Number(termSec) : 1;
  const effectiveAnnualAprBps = Math.round((aprBps * utilizationBps) / 10000);
  const periodicRate = (aprBps / 10000) * (utilizationBps / 10000);
  const effectiveApyPct =
    periodsPerYear > 0 && periodicRate > 0
      ? Number(((Math.pow(1 + periodicRate / periodsPerYear, periodsPerYear) - 1) * 100).toFixed(2))
      : 0;

  return {
    utilizationBps,
    projectedTermInterest,
    effectiveAnnualAprBps,
    effectiveApyPct,
  };
}
