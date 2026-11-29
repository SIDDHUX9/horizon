import React from 'react';
import { getRuntimeMode, setDemoMode } from '../services/runtimeMode';
import { isDeploymentVerified } from '../services/deploymentGate';

/**
 * Production runtime status bar. Hidden automatically whenever the canonical
 * Midnight deployment is verified; surfaces a clear banner only when running
 * on an un-deployed network or when explicit local demo mode (?demo=1) is active.
 */
export const DemoModeBanner: React.FC = () => {
  const mode = getRuntimeMode();
  const isDemo = mode === 'demo';
  const verified = isDeploymentVerified();

  const exitLocalPreview = () => {
    setDemoMode(false);
    const url = new URL(window.location.href);
    url.searchParams.delete('demo');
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
        {isDemo ? 'Local Testnet Session' : 'Network Deployment Required'}
      </span>
      <span className="mx-2 opacity-60">•</span>
      <span className="font-medium">
        {isDemo
          ? 'Using browser-local test ledger (?demo=1). On-chain Midnight Preview transactions are disabled in this session.'
          : 'No confirmed Horizon contract deployment found for this network configuration.'}
      </span>
      {isDemo && (
        <button
          type="button"
          className="ml-3 rounded-full border border-current/25 bg-white/70 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide hover:bg-white transition"
          onClick={exitLocalPreview}
        >
          Switch to Live Preview
        </button>
      )}
    </div>
  );
};
