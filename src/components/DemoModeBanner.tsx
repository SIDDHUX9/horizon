import React from 'react';
import { getRuntimeMode, setDemoMode } from '../services/runtimeMode';
import { isDeploymentVerified } from '../services/deploymentGate';

/**
 * Honesty banner. Production mode is the default and stays non-dismissible
 * whenever no verified deployment exists. Interactive Sandbox mode is an
 * explicit opt-in via ?demo=1 or the toggle button and is clearly labelled as
 * browser-local simulation.
 */
export const DemoModeBanner: React.FC = () => {
  const mode = getRuntimeMode();
  const isDemo = mode === 'demo';
  const verified = isDeploymentVerified();

  const toggleSandbox = () => {
    setDemoMode(!isDemo);
    const url = new URL(window.location.href);
    if (isDemo) url.searchParams.delete('demo');
    else url.searchParams.set('demo', '1');
    window.location.href = url.toString();
  };

  if (!isDemo && verified) {
    return null;
  }

  return (
    <div
      className={`sticky top-0 z-50 w-full border-b px-4 py-2 text-center text-[11px] font-semibold backdrop-blur ${
        isDemo
          ? 'border-amber-300 bg-amber-100/95 text-amber-950'
          : 'border-rose-300 bg-rose-100/95 text-rose-950'
      }`}
    >
      <span className="font-extrabold uppercase tracking-wider">
        {isDemo ? 'Interactive Sandbox (Simulated)' : 'Protocol Not Live'}
      </span>
      <span className="mx-2 opacity-60">•</span>
      <span className="font-medium">
        {isDemo
          ? 'Protocol state and proof progress are simulated in this browser. No on-chain transactions are submitted.'
          : 'Live circuit calls require a verified deployment and wallet session. Use Interactive Sandbox to test the full flow locally.'}
      </span>
      <button
        type="button"
        className="ml-3 rounded-full border border-current/25 bg-white/70 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide hover:bg-white transition"
        onClick={toggleSandbox}
      >
        {isDemo ? 'Exit Sandbox' : 'Enter Sandbox'}
      </button>
    </div>
  );
};
