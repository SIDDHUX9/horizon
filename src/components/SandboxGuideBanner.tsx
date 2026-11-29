import React, { useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, Circle, Compass } from 'lucide-react';
import type { ProtocolRoute } from '../services/router';

interface SandboxGuideBannerProps {
  walletConnected: boolean;
  hasPool: boolean;
  hasCommitment: boolean;
  hasLoan: boolean;
  hasSettlementOrLiquidation: boolean;
  onNavigate: (route: ProtocolRoute) => void;
  onOpenWalletModal: () => void;
}

export const SandboxGuideBanner: React.FC<SandboxGuideBannerProps> = ({
  walletConnected,
  hasPool,
  hasCommitment,
  hasLoan,
  hasSettlementOrLiquidation,
  onNavigate,
  onOpenWalletModal,
}) => {
  const [collapsed, setCollapsed] = useState(false);

  const steps = [
    {
      id: 'wallet',
      label: '1. Connect Wallet',
      done: walletConnected,
      action: onOpenWalletModal,
    },
    {
      id: 'pool',
      label: '2. Create / Pick Pool',
      done: hasPool,
      action: () => onNavigate('lender'),
    },
    {
      id: 'snapshot',
      label: '3. Commit Snapshot',
      done: hasCommitment,
      action: () => onNavigate('borrower'),
    },
    {
      id: 'loan',
      label: '4. Request Loan',
      done: hasLoan,
      action: () => onNavigate('borrower'),
    },
    {
      id: 'settle',
      label: '5. Repay or Liquidate',
      done: hasSettlementOrLiquidation,
      action: () => onNavigate('loans'),
    },
  ];

  const completedCount = steps.filter((s) => s.done).length;

  return (
    <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-semibold text-amber-950">
          <Compass className="w-4 h-4 text-amber-700" />
          <span>Interactive Sandbox Walkthrough</span>
          <span className="rounded-full bg-white border border-amber-200 px-2 py-0.5 font-mono text-[10px]">
            {completedCount}/{steps.length} complete
          </span>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-900 hover:underline"
        >
          <span>{collapsed ? 'Show steps' : 'Hide steps'}</span>
          {collapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
        </button>
      </div>

      {!collapsed && (
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          {steps.map((step) => (
            <button
              key={step.id}
              type="button"
              onClick={step.action}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition ${
                step.done
                  ? 'border-emerald-200 bg-white text-emerald-900'
                  : 'border-amber-200/80 bg-white/80 text-[#11161a] hover:border-amber-400'
              }`}
            >
              {step.done ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              ) : (
                <Circle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              )}
              <span className="font-semibold text-[11px] truncate">{step.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
