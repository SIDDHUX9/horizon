/**
 * Tracks client proof generation latency percentiles per circuit without storing
 * any witness inputs or proof payloads.
 */

const samples = [];
const MAX_SAMPLES = 200;

export function recordProofLatency(circuit, durationMs, ok = true) {
  const ms = Math.max(0, Number(durationMs) || 0);
  samples.push({
    circuit: String(circuit || 'unknown'),
    durationMs: ms,
    ok: Boolean(ok),
    recordedAt: Date.now(),
  });
  if (samples.length > MAX_SAMPLES) {
    samples.shift();
  }
}

export function clearProofLatencySamples() {
  samples.length = 0;
}

export function getProofLatencySummary(circuitFilter = null) {
  const filtered = circuitFilter
    ? samples.filter((s) => s.circuit === circuitFilter)
    : samples;
  if (filtered.length === 0) {
    return { count: 0, avgMs: 0, p95Ms: 0, successRatePct: 100 };
  }
  const sorted = [...filtered].map((s) => s.durationMs).sort((a, b) => a - b);
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const p95Idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95));
  const okCount = filtered.filter((s) => s.ok).length;
  return {
    count: filtered.length,
    avgMs: Math.round(sum / filtered.length),
    p95Ms: sorted[p95Idx],
    successRatePct: Math.round((okCount / filtered.length) * 100),
  };
}
