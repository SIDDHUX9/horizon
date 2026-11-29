/**
 * Runtime mode selection. Production mode is always the default so simulated
 * browser state is never mistaken for on-chain protocol state.
 *
 * Interactive Sandbox (demo) mode requires an explicit opt-in via `?demo=1`,
 * `VITE_DEMO_MODE=true`, or the explicit "Enter Sandbox" action.
 */
export type RuntimeMode = 'demo' | 'production';

const DEMO_STORAGE_KEY = 'horizon:demo-mode';

export function isDemoAllowed(): boolean {
  return true;
}

function hasExplicitDemoFlag(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  const queryFlag = params.get('demo');
  if (queryFlag === '1' || queryFlag === 'true') return true;
  if (queryFlag === '0' || queryFlag === 'false') return false;
  try {
    return window.localStorage.getItem(DEMO_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function getRuntimeMode(): RuntimeMode {
  if (import.meta.env.VITE_DEMO_MODE === 'true') return 'demo';
  return hasExplicitDemoFlag() ? 'demo' : 'production';
}

export function setDemoMode(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (enabled) window.localStorage.setItem(DEMO_STORAGE_KEY, 'true');
    else window.localStorage.removeItem(DEMO_STORAGE_KEY);
  } catch {
    // Storage unavailable; the URL flag remains the fallback.
  }
}

export class ProductionModeError extends Error {
  constructor(action: string) {
    super(
      `${action} is disabled: the protocol is not deployed and verified. Add ?demo=1 or click "Launch Interactive Sandbox" to test the browser simulation.`
    );
    this.name = 'ProductionModeError';
  }
}

/** Throws in production mode. Call at the top of every simulator-backed handler. */
export function assertDemoMode(action: string, mode: RuntimeMode): void {
  if (mode !== 'demo') throw new ProductionModeError(action);
}
