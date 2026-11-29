import React from 'react';
import { Play, ShieldAlert } from 'lucide-react';
import { getDeploymentRecord } from '../services/deploymentGate';
import { setDemoMode } from '../services/runtimeMode';

interface ProtocolOfflinePanelProps {
  circuit?: string;
}

/** Replaces live contract forms until a verified deployment exists, with an explicit Sandbox opt-in. */
export const ProtocolOfflinePanel: React.FC<ProtocolOfflinePanelProps> = ({ circuit }) => {
  const record = getDeploymentRecord();

  const handleLaunchSandbox = () => {
    setDemoMode(true);
    const url = new URL(window.location.href);
    url.searchParams.set('demo', '1');
    window.location.href = url.toString();
  };

  return (
    <div className="mx-auto max-w-3xl rounded-3xl border border-rose-200 bg-white p-8 shadow-sm">
      <div className="flex items-start gap-4">
        <div className="rounded-2xl bg-rose-50 p-3 text-rose-700">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <div className="space-y-4">
          <div>
            <div className="font-mono text-[11px] font-bold uppercase tracking-widest text-rose-700">
              Live Mode — Not Yet Deployed
            </div>
            <h2 className="mt-1 text-2xl font-serif text-[#11161a]">
              On-chain circuit calls are waiting for a verified deployment
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-[#525f6c]">
            No independently verified Horizon contract deployment exists on {record.network} yet. To
            avoid misrepresenting browser data as real blockchain transactions, live submissions stay
            disabled until a deployment is confirmed.
          </p>
          {circuit && (
            <p className="rounded-xl border border-[#eaeae5] bg-[#f8f8f6] p-3 font-mono text-xs text-[#11161a]">
              Gated circuit: <strong>{circuit}()</strong>
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleLaunchSandbox}
              className="inline-flex items-center gap-2 rounded-full bg-[#11161a] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-black active:scale-95"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Launch Interactive Sandbox</span>
            </button>
            <span className="text-xs text-[#707e8c]">
              Try pool creation, ZK snapshot underwriting, loans, repayment &amp; liquidation in browser simulation.
            </span>
          </div>
          <p className="text-xs leading-relaxed text-[#707e8c]">
            To enable live on-chain circuit calls, deploy the contract, verify its address and
            transaction on the live indexer with{' '}
            <code className="rounded bg-[#f5f5f0] px-1.5 py-0.5">npm run confirm:deployment</code>,
            and rebuild.
          </p>
        </div>
      </div>
    </div>
  );
};
