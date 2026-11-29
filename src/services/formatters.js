/**
 * Pure protocol display formatters shared across live UI components and explorer views.
 */

export function formatNight(amount) {
  if (amount == null) return '0 NIGHT';
  const num = typeof amount === 'bigint' ? Number(amount) : Number(amount);
  if (!Number.isFinite(num)) return `${String(amount)} NIGHT`;
  return `${num.toLocaleString('en-US')} NIGHT`;
}

export function formatBps(bps) {
  const num = Number(bps);
  if (!Number.isFinite(num)) return '0.00%';
  return `${(num / 100).toFixed(2)}%`;
}

export function truncateHex(value, head = 8, tail = 6) {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  if (raw.length <= head + tail + 3) return raw;
  return `${raw.slice(0, head)}...${raw.slice(-tail)}`;
}

export function formatDurationSeconds(seconds) {
  const secs = Math.max(0, Math.floor(Number(seconds) || 0));
  if (secs < 60) return `${secs}s`;
  if (secs < 3600) return `${Math.floor(secs / 60)}m`;
  if (secs < 86400) return `${Math.floor(secs / 3600)}h`;
  const days = Math.floor(secs / 86400);
  return `${days} day${days === 1 ? '' : 's'}`;
}

export function formatUsd(amount) {
  const num = typeof amount === 'bigint' ? Number(amount) : Number(amount);
  if (!Number.isFinite(num)) return '$0';
  return `$${num.toLocaleString('en-US')}`;
}
