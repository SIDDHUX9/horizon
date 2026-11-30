import React from 'react';
import { getRuntimeMode } from '../services/runtimeMode';
import { isDeploymentVerified } from '../services/deploymentGate';

/**
 * Surfaces an alert only when live-only mode is requested on an unverified network.
 * Otherwise remains hidden so the Horizon workspace renders cleanly.
 */
export const DemoModeBanner: React.FC = () => {
  const mode = getRuntimeMode();
  const verified = isDeploymentVerified();

  if (mode === 'demo' || verified) {
    return null;
  }

  return (
    <div className="sticky top-0 z-50 w-full border-b border-rose-300 bg-rose-100/95 px-4 py-2 text-center text-[11px] font-semibold text-rose-950 backdrop-blur">
      <span className="font-extrabold uppercase tracking-wider">Network Deployment Required</span>
      <span className="mx-2 opacity-60">•</span>
      <span className="font-medium">
        No confirmed Horizon contract deployment found for this network configuration.
      </span>
    </div>
  );
};
