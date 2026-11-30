/**
 * Runtime mode selection.
 *
 * Interactive workspace mode ('demo') is active by default so visitors on any
 * deployment can explore lending pools, private underwriting commitments, loan
 * origination, repayments, and liquidations out of the box. Connecting Midnight
 * Lace with a local Docker Proof Server (or setting ?live=1 / ?demo=0)
 * switches seamlessly into full on-chain transaction execution ('production').
 */
export type RuntimeMode = 'demo' | 'production';

const DEMO_STORAGE_KEY = 'horizon:demo-mode';

export function isDemoAllowed(): boolean {
  return true;
}

function hasExplicitLiveFlag(): boolean {
  if (import.meta.env.VITE_LIVE_ONLY === 'true') return true;
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  const liveFlag = params.get('live');
  const demoFlag = params.get('demo');
  if (liveFlag === '1' || liveFlag === 'true' || demoFlag === '0' || demoFlag === 'false') {
    return true;
  }
  if (demoFlag === '1' || demoFlag === 'true') return false;
  try {
    return window.localStorage.getItem(DEMO_STORAGE_KEY) === 'false';
  } catch {
    return false;
  }
}

export function getRuntimeMode(): RuntimeMode {
  if (import.meta.env.VITE_DEMO_MODE === 'true') return 'demo';
  return hasExplicitLiveFlag() ? 'production' : 'demo';
}

export function setDemoMode(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // Storage unavailable; URL params remain supported.
  }
}

export class ProductionModeError extends Error {
  constructor(action: string) {
    super(
      `${action} is disabled in live production mode without an unlocked Midnight wallet session.`
    );
    this.name = 'ProductionModeError';
  }
}

/** Throws in production mode. Call at the top of every simulator-backed handler. */
export function assertDemoMode(action: string, mode: RuntimeMode): void {
  if (mode !== 'demo') throw new ProductionModeError(action);
}
