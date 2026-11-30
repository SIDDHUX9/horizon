import React, { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, Rocket, ShieldCheck, ShieldAlert, Wallet } from 'lucide-react';
import { getDeploymentRecord, isDeploymentVerified } from '../services/deploymentGate';
import { explorerContractUrl, explorerTransactionUrl } from '../services/explorerUrls';
import { formatProviderError } from '../services/errorFormat';
import { evaluatePrivateStatePassword } from '../services/passwordPolicy';
import { checkLocalProofServer, type ProofServerHealth } from '../services/proofServerHealth';
import type { HorizonDeployResult } from '../services/midnightProtocolClient';

interface ProtocolOfflinePanelProps {
  circuit?: string;
  walletConnected?: boolean;
  onOpenWalletModal?: () => void;
  onDeployViaWallet?: (password: string) => Promise<HorizonDeployResult>;
}

/**
 * Guides users to connect and unlock their Midnight wallet when the contract is
 * verified on-chain, or deploy the compiled contract when targeting an undeployed network.
 */
export const ProtocolOfflinePanel: React.FC<ProtocolOfflinePanelProps> = ({
  circuit,
  walletConnected = false,
  onOpenWalletModal,
  onDeployViaWallet,
}) => {
  const record = getDeploymentRecord();
  const verified = isDeploymentVerified(record.network);
  const [deployPassword, setDeployPassword] = useState('');
  const [deploying, setDeploying] = useState(false);
  const [deployError, setDeployError] = useState<string | null>(null);
  const [deployResult, setDeployResult] = useState<HorizonDeployResult | null>(null);
  const [proofServerHealth, setProofServerHealth] = useState<ProofServerHealth | null>(null);

  useEffect(() => {
    void checkLocalProofServer().then(setProofServerHealth);
  }, []);

  const handleRealDeploy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onDeployViaWallet) return;
    if (!deployPassword) {
      setDeployError('Enter a private-state password to initialize the contract deployer.');
      return;
    }
    setDeploying(true);
    setDeployError(null);
    try {
      const result = await onDeployViaWallet(deployPassword);
      setDeployResult(result);
      setDeployPassword('');
    } catch (err: any) {
      setDeployError(formatProviderError(err, 'On-chain deployment failed.'));
    } finally {
      setDeploying(false);
    }
  };

  if (verified && record.contractAddress) {
    return (
      <div className="mx-auto max-w-3xl rounded-3xl border border-emerald-200 bg-white p-8 shadow-sm">
        <div className="flex items-start gap-4">
          <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-700">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div className="space-y-4 flex-1 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-mono text-[11px] font-bold uppercase tracking-widest text-emerald-700">
                  Live on Midnight {record.network} • Block #{record.blockHeight ?? 'Verified'}
                </div>
                <h2 className="mt-1 text-2xl font-serif text-[#11161a]">
                  Connect your wallet to run {circuit ? `${circuit}()` : 'protocol circuits'}
                </h2>
              </div>
              <span
                className={`text-[10px] font-mono px-2.5 py-1 rounded-full border ${
                  proofServerHealth?.reachable
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-[#f8f8f6] border-[#d5d5cf] text-[#525f6c]'
                }`}
              >
                {proofServerHealth === null
                  ? 'Checking Proof Server :6300…'
                  : proofServerHealth.reachable
                  ? `Proof Server :6300 ONLINE (${proofServerHealth.latencyMs}ms)`
                  : 'Proof Server :6300 Offline'}
              </span>
            </div>

            <p className="text-sm leading-relaxed text-[#525f6c]">
              Horizon is deployed and independently verified on Midnight {record.network}. Connect your
              Midnight Lace wallet and unlock your private-state store to prove and submit zero-knowledge
              circuit calls directly on-chain.
            </p>

            <div className="rounded-2xl border border-[#eaeae5] bg-[#f8f8f6] p-4 space-y-2 text-xs font-mono text-[#11161a]">
              <div className="break-all">
                <span className="text-[#707e8c]">Contract:</span> {record.contractAddress}
              </div>
              {record.deployTxHash && (
                <div className="break-all">
                  <span className="text-[#707e8c]">Deploy Tx:</span> {record.deployTxHash}
                </div>
              )}
              <div className="flex flex-wrap gap-4 pt-1 font-sans">
                <a
                  href={explorerContractUrl(record.contractAddress)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-emerald-800 hover:underline"
                >
                  <span>View Contract on Explorer</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                {record.deployTxHash && (
                  <a
                    href={explorerTransactionUrl(record.deployTxHash)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-emerald-800 hover:underline"
                  >
                    <span>View Deploy Transaction</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>

            {onOpenWalletModal && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onOpenWalletModal}
                  className="inline-flex items-center gap-2 rounded-full bg-[#11161a] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-black active:scale-95"
                >
                  <Wallet className="h-3.5 w-3.5" />
                  <span>{walletConnected ? 'Unlock Private State Session' : 'Connect Midnight Wallet'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl rounded-3xl border border-rose-200 bg-white p-8 shadow-sm">
      <div className="flex items-start gap-4">
        <div className="rounded-2xl bg-rose-50 p-3 text-rose-700">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <div className="space-y-4 flex-1 min-w-0">
          <div>
            <div className="font-mono text-[11px] font-bold uppercase tracking-widest text-rose-700">
              Deployment Required ({record.network})
            </div>
            <h2 className="mt-1 text-2xl font-serif text-[#11161a]">
              On-chain circuit calls require a verified deployment
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-[#525f6c]">
            No independently verified Horizon contract deployment exists on {record.network} yet.
            Deploy the verified Compact bundle below or run <code>npm run deploy:live</code>.
          </p>
          {circuit && (
            <p className="rounded-xl border border-[#eaeae5] bg-[#f8f8f6] p-3 font-mono text-xs text-[#11161a]">
              Target circuit: <strong>{circuit}()</strong>
            </p>
          )}

          {/* Real Lace + Proof Server Deployment Card */}
          {onDeployViaWallet && (
            <div className="rounded-2xl border border-[#eaeae5] bg-[#f8f8f6] p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-bold text-[#11161a] flex items-center gap-2">
                  <Rocket className="w-4 h-4 text-emerald-700" />
                  <span>Deploy Horizon Contract to Midnight ({record.network})</span>
                </div>
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                    proofServerHealth?.reachable
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-white border-[#d5d5cf] text-[#525f6c]'
                  }`}
                >
                  {proofServerHealth === null
                    ? 'Checking Proof Server :6300…'
                    : proofServerHealth.reachable
                    ? `Proof Server :6300 ONLINE (${proofServerHealth.latencyMs}ms)`
                    : 'Proof Server :6300 Not Detected'}
                </span>
              </div>
              {!walletConnected ? (
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={onOpenWalletModal}
                    className="inline-flex items-center gap-2 rounded-full bg-[#11161a] px-4 py-2 text-xs font-bold text-white hover:bg-black transition"
                  >
                    <Wallet className="w-3.5 h-3.5" />
                    <span>Connect Funded Lace Wallet to Deploy</span>
                  </button>
                  <span className="text-xs text-[#707e8c]">
                    Uses <code>deployContract()</code> with compiled ZKIR &amp; verifier keys.
                  </span>
                </div>
              ) : (
                <form onSubmit={(e) => void handleRealDeploy(e)} className="space-y-3">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="password"
                      placeholder="Private-state password (local LevelDB)"
                      className="flex-1 rounded-xl border border-[#d5d5cf] bg-white px-3 py-2 font-mono text-xs text-[#11161a]"
                      value={deployPassword}
                      onChange={(e) => setDeployPassword(e.target.value)}
                    />
                    <button
                      type="submit"
                      disabled={deploying}
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-700 hover:bg-emerald-800 px-5 py-2 text-xs font-bold text-white disabled:opacity-50 transition"
                    >
                      <Rocket className="w-3.5 h-3.5" />
                      <span>{deploying ? 'Proving & Broadcasting…' : 'Deploy Contract Now'}</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-[#707e8c]">
                    {deployPassword.length === 0
                      ? 'Midnight.js requires >= 16 chars with 3+ character types and no 4+ repeated/sequential runs.'
                      : evaluatePrivateStatePassword(deployPassword).valid
                      ? 'Password satisfies Midnight.js LevelDB policy.'
                      : `Password check: ${evaluatePrivateStatePassword(deployPassword).errors[0]}`}
                  </p>
                </form>
              )}

              {deployError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-mono text-rose-900 break-all">
                  {deployError}
                </div>
              )}

              {deployResult && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 space-y-2 text-xs font-mono text-emerald-950">
                  <div className="flex items-center gap-2 font-sans font-bold text-emerald-800">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Deployment Transaction Submitted!</span>
                  </div>
                  <div className="break-all">Contract: {deployResult.contractAddress}</div>
                  <div className="break-all">Tx Hash: {deployResult.txId}</div>
                  <div className="flex flex-wrap gap-3 pt-1 font-sans">
                    <a
                      href={explorerContractUrl(deployResult.contractAddress)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 underline font-semibold"
                    >
                      <span>View Contract</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    {deployResult.txId !== 'unknown' && (
                      <a
                        href={explorerTransactionUrl(deployResult.txId)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 underline font-semibold"
                      >
                        <span>View Tx</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                  <div className="pt-2 border-t border-emerald-200 text-[11px]">
                    Next: run{' '}
                    <code className="bg-white px-1.5 py-0.5 rounded border border-emerald-200 select-all">
                      npm run confirm:deployment -- --address {deployResult.contractAddress} --tx {deployResult.txId}
                    </code>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
