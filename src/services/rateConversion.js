/**
 * Unit conversion helpers between basis points, percentages, and DUST Specks.
 */

export function bpsToPercentString(bps, decimals = 2) {
  const val = Number(bps ?? 0) / 100;
  return `${val.toFixed(decimals)}%`;
}

export function percentToBps(percent) {
  const parsed = Number(percent);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.round(parsed * 100);
}

export function aprBpsToTermRateBps(aprBps, termDays) {
  const days = Math.max(0, Number(termDays) || 0);
  return Math.round((Number(aprBps || 0) * days) / 365);
}

export function dustSpecksToTdust(specks) {
  const num = typeof specks === 'bigint' ? Number(specks) : Number(specks ?? 0);
  if (!Number.isFinite(num)) return '0 tDUST';
  return `${(num / 1_000_000).toLocaleString('en-US', { maximumFractionDigits: 4 })} tDUST`;
}
