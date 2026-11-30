/**
 * Exact BigInt debt-to-income (DTI) calculation matching horizon.compact invariants.
 */

export function computeDtiBps(existingDebt, actualIncome) {
  const inc = BigInt(actualIncome ?? 0);
  const debt = BigInt(existingDebt ?? 0);
  if (inc <= 0n) return 10000;
  if (debt <= 0n) return 0;
  return Number((debt * 10000n) / inc);
}

export function maxAllowedDebtForIncome(actualIncome, maxDtiBps) {
  const inc = BigInt(actualIncome ?? 0);
  const maxBps = BigInt(maxDtiBps ?? 0);
  if (inc <= 0n || maxBps <= 0n) return 0n;
  return (inc * maxBps) / 10000n;
}

export function classifyDtiBand(dtiBps) {
  const bps = Number(dtiBps ?? 0);
  if (bps <= 2000) return 'Low Leverage';
  if (bps <= 3800) return 'Balanced';
  return 'High Leverage';
}
