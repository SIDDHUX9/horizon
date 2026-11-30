import React, { useEffect, useState } from 'react';
import { Check, CheckCircle2, Copy, Cpu, ExternalLink, RefreshCw, Server, Terminal, Wallet, X } from 'lucide-react';
import { checkLocalProofServer, type ProofServerHealth } from '../services/proofServerHealth';
import { getDeploymentRecord } from '../services/deploymentGate';
import { explorerContractUrl } from '../services/explorerUrls';

interface ProofServerSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConnectWallet: () => void;
}

const DOCKER_COMMANDS = [
  {
    id: 'pull',
    title: '1. Pull the Midnight Ledger v9 Proof Server image',
    cmd: 'docker pull midnightntwrk/proof-server:9.0.2',
  },
  {
    id: 'run',
    title: '2. Start the local ZK Prover on port 6300',
    cmd: 'docker run -d --name midnight-proof-server -p 6300:6300 midnightntwrk/proof-server:9.0.2',
  },
  {
    id: 'health',
    title: '3. Confirm proof server readiness',
    cmd: 'curl http://127.0.0.1:6300/health',
  },
];

export const ProofServerSetupModal: React.FC<ProofServerSetupModalProps> = ({
  isOpen,
  onClose,
  onConnectWallet,
}) => {
  const [health, setHealth] = useState<ProofServerHealth | null>(null);
  const [checking, setChecking] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const record = getDeploymentRecord();

  const probeServer = async () => {
    setChecking(true);
    try {
      setHealth(await checkLocalProofServer());
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    void probeServer();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const copyCommand = (id: string, cmd: string) => {
    void navigator.clipboard.writeText(cmd);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Unlock full potential by setting up Docker Proof Server"
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
    >
      <div className="relative w-full max-w-2xl rounded-3xl border border-[#eaeae5] bg-white p-6 sm:p-8 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Docker Proof Server setup"
          className="absolute right-5 top-5 rounded-full p-2 text-[#707e8c] hover:bg-[#f5f5f0] hover:text-[#11161a] transition"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-start gap-3.5 pr-8">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-mono uppercase tracking-widest font-bold text-emerald-700">
              Full On-Chain ZK Proving Mode
            </div>
            <h3 className="text-xl sm:text-2xl font-serif text-[#11161a] mt-0.5">
              Unlock full potential by setting up Docker Proof Server
            </h3>
            <p className="text-xs sm:text-sm text-[#525f6c] mt-1 leading-relaxed">
              Run Midnight&apos;s local ZK prover on <code>127.0.0.1:6300</code> alongside Midnight Lace to
              generate real Halo2 zero-knowledge proofs and submit live transactions to contract{' '}
              <code>{record.contractAddress ? `${record.contractAddress.slice(0, 10)}...` : 'preview'}</code>.
            </p>
          </div>
        </div>

        {/* Live Probe Status */}
        <div className="p-4 rounded-2xl bg-[#f8f8f6] border border-[#eaeae5] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs">
            <Server className={`w-4 h-4 ${health?.reachable ? 'text-emerald-600' : 'text-[#707e8c]'}`} />
            <div>
              <div className="font-bold text-[#11161a]">
                Local Proof Server (127.0.0.1:6300)
              </div>
              <div className="font-mono text-[11px] text-[#525f6c]">
                {health === null
                  ? 'Checking local Docker daemon...'
                  : health.reachable
                  ? `ONLINE — responding in ${health.latencyMs}ms (ready for live proving)`
                  : 'Not detected on port 6300 — run the Docker command below'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void probeServer()}
            disabled={checking}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#d5d5cf] bg-white px-3 py-1.5 text-xs font-semibold text-[#11161a] hover:bg-[#f5f5f0] transition disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
            <span>Re-check :6300</span>
          </button>
        </div>

        {/* Setup Commands */}
        <div className="space-y-3">
          {DOCKER_COMMANDS.map((step) => (
            <div key={step.id} className="rounded-2xl border border-[#eaeae5] bg-white p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#11161a]">
                <span className="flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5 text-[#707e8c]" />
                  {step.title}
                </span>
                <button
                  type="button"
                  onClick={() => copyCommand(step.id, step.cmd)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#d5d5cf] bg-[#f8f8f6] px-2.5 py-0.5 text-[11px] font-medium hover:bg-[#eaeae5] transition"
                >
                  {copiedId === step.id ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-700" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="rounded-xl bg-[#11161a] px-3 py-2 font-mono text-[11px] text-emerald-300 overflow-x-auto">
                <code>{step.cmd}</code>
              </pre>
            </div>
          ))}
        </div>

        {/* Verified On-Chain Target Info */}
        {record.contractAddress && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-emerald-950 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>
                Verified Contract on Midnight Preview (Block #{record.blockHeight ?? 327615})
              </span>
            </div>
            <a
              href={explorerContractUrl(record.contractAddress)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-emerald-800 hover:underline"
            >
              <span>Inspect on Explorer</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}

        {/* Footer CTA */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#eaeae5]">
          <span className="text-[11px] text-[#707e8c]">
            Step 4: Connect your Midnight Lace wallet once Docker Proof Server is running.
          </span>
          <button
            type="button"
            onClick={() => {
              onClose();
              onConnectWallet();
            }}
            className="inline-flex items-center gap-2 rounded-full bg-[#11161a] px-5 py-2.5 text-xs font-bold text-white hover:bg-black transition shadow-sm"
          >
            <Wallet className="w-3.5 h-3.5" />
            <span>Connect Lace Wallet</span>
          </button>
        </div>
      </div>
    </div>
  );
};
