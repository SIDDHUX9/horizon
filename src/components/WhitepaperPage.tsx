import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Layers,
  Lock,
  Shield,
  Terminal,
} from 'lucide-react';
import { ProtocolRoute } from '../services/router';
import deployedContractData from '../contracts/deployed-contract.json';
import { HORIZON_CIRCUIT_META, listHorizonCircuits } from '../services/circuitSelectorMeta';
import {
  explorerBlockUrl,
  explorerContractUrl,
  explorerTransactionUrl,
} from '../services/explorerUrls';

interface WhitepaperPageProps {
  onNavigate: (route: ProtocolRoute) => void;
  blockHeight?: number;
}

export const WhitepaperPage: React.FC<WhitepaperPageProps> = ({ onNavigate, blockHeight }) => {
  const [copied, setCopied] = useState(false);
  const [activeSection, setActiveSection] = useState('abstract');

  const deployment = deployedContractData as {
    network?: string;
    deploymentStatus?: string;
    verifiedOnChain?: boolean;
    contractAddress?: string | null;
    deployTxHash?: string | null;
    blockHeight?: number | null;
    blockHash?: string | null;
    timestamp?: string | null;
    verification?: {
      status?: string;
      source?: string;
      checkedAt?: string;
    };
  };

  const deploymentVerified = deployment.verifiedOnChain === true && Boolean(deployment.contractAddress);
  const contractAddress = deployment.contractAddress;
  const deployTxHash = deployment.deployTxHash;
  const displayBlockHeight = blockHeight || deployment.blockHeight || undefined;
  const circuitList = listHorizonCircuits();

  const sections = [
    { id: 'abstract', title: 'Abstract & Executive Summary' },
    { id: 'trilemma', title: '1. The Confidential Underwriting Trilemma' },
    { id: 'architecture', title: '2. Dual-Ledger Architecture & State Model' },
    { id: 'mathematics', title: '3. Mathematical Formulations & Cross-Multiplication' },
    { id: 'circuits', title: '4. Compact Smart Contract Circuits' },
    { id: 'prover', title: '5. Proof Server & Local Proving Pipeline' },
    { id: 'security', title: '6. Security, Privacy & Protocol Scope' },
    { id: 'deployment', title: '7. Verified Preview Deployment Record' },
    { id: 'comparison', title: '8. Comparative Matrix: Horizon vs. Legacy DeFi' },
    { id: 'roadmap', title: '9. Research Roadmap & Conclusion' },
  ];

  const handleCopyMarkdown = () => {
    const statusLabel = deploymentVerified
      ? `Verified on Midnight Preview (Block #${deployment.blockHeight ?? 'confirmed'})`
      : 'Preview pending verification';
    const text = `# HORIZON PROTOCOL: Zero-Knowledge Private Underwriting & Dual-Ledger Credit Infrastructure on Midnight
Version: 2.0 (compactc 0.36.1 / runtime 0.21.0)
Status: ${statusLabel}
Contract: ${contractAddress || 'Unassigned'}
Deploy Tx: ${deployTxHash || 'Unassigned'}
Repository: https://github.com/SIDDHUX9/horizon

Full specification available in WHITEPAPER.md.`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDownload = () => {
    window.open('https://github.com/SIDDHUX9/horizon/blob/main/WHITEPAPER.md', '_blank');
  };

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
      setActiveSection(id);
    }
  };

  return (
    <div className="min-h-screen bg-[#fbfbf9] text-[#11161a] font-sans antialiased selection:bg-[#11161a] selection:text-white">
      {/* Top Sticky Navigation */}
      <header className="sticky top-0 z-50 w-full bg-[#fbfbf9]/90 backdrop-blur-md border-b border-[#eaeae5]">
        <div className="max-w-7xl mx-auto px-6 sm:px-12 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => onNavigate('landing')}
              className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#525f6c] hover:text-[#11161a] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Home</span>
            </button>
            <div className="h-4 w-[1px] bg-[#d5d5cf] hidden sm:block" />
            <button
              type="button"
              onClick={() => onNavigate('landing')}
              className="text-lg sm:text-xl font-black tracking-[0.18em] text-[#11161a] uppercase cursor-pointer hover:opacity-80 transition-opacity"
            >
              H O R I Z O N
            </button>
          </div>

          {/* Links & Quick Actions */}
          <div className="flex items-center gap-3 sm:gap-6 text-sm font-medium">
            <button
              type="button"
              onClick={() => onNavigate('borrower')}
              className="hidden md:inline-block text-[#525f6c] hover:text-[#11161a] transition-colors"
            >
              Borrow
            </button>
            <button
              type="button"
              onClick={() => onNavigate('lender')}
              className="hidden md:inline-block text-[#525f6c] hover:text-[#11161a] transition-colors"
            >
              Lend
            </button>
            <button
              type="button"
              onClick={() => onNavigate('explorer')}
              className="hidden md:inline-block text-[#525f6c] hover:text-[#11161a] transition-colors"
            >
              Explorer
            </button>
            <button
              type="button"
              onClick={() => onNavigate('contract')}
              className="hidden md:inline-block text-[#525f6c] hover:text-[#11161a] transition-colors"
            >
              Code &amp; ZKIR
            </button>

            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#d5d5cf] bg-white hover:bg-[#f2f2ee] text-xs font-semibold text-[#11161a] transition-colors shadow-sm"
              title="Copy citation reference"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-[#525f6c]" />}
              <span>{copied ? 'Copied' : 'Cite'}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('borrower')}
              className="bg-[#11161a] hover:bg-black text-white text-xs sm:text-sm font-semibold px-4 py-2 rounded-full transition-all shadow-sm active:scale-95"
            >
              Launch App
            </button>
          </div>
        </div>
      </header>

      {/* Hero Header Section */}
      <section className="relative w-full border-b border-[#eaeae5] bg-gradient-to-b from-[#f5f5f0] to-[#fbfbf9] py-16 sm:py-20">
        <div className="max-w-5xl mx-auto px-6 sm:px-12 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#d5d5cf] bg-white/80 text-xs font-semibold tracking-wider uppercase text-[#424c56] mb-6 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Midnight Preview • Technical Specification v2.0</span>
          </div>

          <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl font-normal leading-[1.08] tracking-tight text-[#11161a] mb-6">
            HORIZON PROTOCOL
          </h1>
          <p className="max-w-3xl mx-auto text-lg sm:text-xl text-[#424c56] font-normal leading-relaxed mb-8">
            Zero-Knowledge Private Underwriting &amp; Dual-Ledger Credit Infrastructure Deployed on Midnight Preview.
          </p>

          {/* Status Badges */}
          <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-mono">
            <div className="px-3 py-1.5 rounded-lg bg-white border border-[#eaeae5] shadow-sm flex items-center gap-1.5 text-[#2d343b]">
              <span className="text-emerald-600 font-bold">●</span>
              <span>Network: Midnight Preview (Ledger v9)</span>
            </div>
            {displayBlockHeight ? (
              <a
                href={explorerBlockUrl(displayBlockHeight)}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-lg bg-white border border-[#eaeae5] shadow-sm flex items-center gap-1.5 text-[#2d343b] hover:border-[#11161a] transition-colors"
              >
                <Clock className="w-3.5 h-3.5 text-cyan-600" />
                <span>Block #{displayBlockHeight}</span>
              </a>
            ) : (
              <div className="px-3 py-1.5 rounded-lg bg-white border border-[#eaeae5] shadow-sm flex items-center gap-1.5 text-[#525f6c]">
                <Clock className="w-3.5 h-3.5 text-cyan-600" />
                <span>Synced to Preview</span>
              </div>
            )}
            <div
              className={`px-3 py-1.5 rounded-lg border shadow-sm flex items-center gap-1.5 ${
                deploymentVerified
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : 'bg-amber-50 border-amber-300 text-amber-900'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{deploymentVerified ? 'Contract Verified:' : 'Deployment Pending:'}</span>
              {deploymentVerified && contractAddress && (
                <a
                  href={explorerContractUrl(contractAddress)}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:underline font-semibold"
                >
                  {contractAddress.slice(0, 8)}...{contractAddress.slice(-6)}
                </a>
              )}
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-white border border-[#eaeae5] shadow-sm flex items-center gap-1.5 text-[#2d343b]">
              <Terminal className="w-3.5 h-3.5 text-purple-600" />
              <span>compactc v0.36.1 • Docker :6300 Prover</span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Two-Column Layout */}
      <div className="max-w-7xl mx-auto px-6 sm:px-12 py-12 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Left Sticky Table of Contents */}
        <aside className="lg:col-span-4 hidden lg:block">
          <div className="sticky top-24 space-y-4">
            <div className="p-5 rounded-2xl bg-white border border-[#eaeae5] shadow-sm">
              <div className="text-xs font-bold uppercase tracking-widest text-[#707e8c] mb-4 flex items-center gap-2">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Table of Contents</span>
              </div>
              <nav className="space-y-1.5 text-sm">
                {sections.map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => scrollTo(sec.id)}
                    className={`w-full text-left px-3 py-2 rounded-lg transition-all text-xs sm:text-[13px] font-medium flex items-center justify-between ${
                      activeSection === sec.id
                        ? 'bg-[#11161a] text-white font-semibold shadow-sm'
                        : 'text-[#525f6c] hover:bg-[#f5f5f0] hover:text-[#11161a]'
                    }`}
                  >
                    <span className="truncate">{sec.title}</span>
                    <ChevronRight className={`w-3.5 h-3.5 ml-2 shrink-0 ${activeSection === sec.id ? 'opacity-100' : 'opacity-40'}`} />
                  </button>
                ))}
              </nav>
            </div>

            {/* Quick Actions Card */}
            <div className="p-5 rounded-2xl bg-[#f5f5f0] border border-[#eaeae5] space-y-3 text-xs">
              <div className="font-bold text-[#11161a] uppercase tracking-wide">Protocol Artifacts</div>
              <div className="text-[#525f6c] leading-relaxed">
                Compact contract source, compiled ZKIR circuits, prover/verifier keys, and the complete Markdown specification live in the repository.
              </div>
              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleDownload}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-white border border-[#d5d5cf] font-semibold text-[#11161a] hover:bg-slate-50 transition"
                >
                  <Download className="w-3.5 h-3.5 text-[#525f6c]" />
                  <span>View WHITEPAPER.md</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('contract')}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-white border border-[#d5d5cf] font-semibold text-[#11161a] hover:bg-slate-50 transition"
                >
                  <Terminal className="w-3.5 h-3.5 text-[#525f6c]" />
                  <span>Inspect Compact &amp; ZKIR</span>
                </button>
              </div>
            </div>
          </div>
        </aside>

        {/* Right Main Article Content */}
        <main className="lg:col-span-8 space-y-16 text-[#242c34] leading-relaxed">
          {/* Abstract */}
          <article id="abstract" className="scroll-mt-28 space-y-4">
            <h2 className="font-serif text-2xl sm:text-3xl font-normal text-[#11161a] border-b border-[#eaeae5] pb-3">
              Abstract &amp; Executive Summary
            </h2>
            <p className="text-base sm:text-[17px] text-[#333d47] leading-relaxed">
              Decentralized finance credit markets remain bounded by an information paradox: without privacy-preserving solvency proofs, permissionless protocols must demand extreme overcollateralization (125%–200%), limiting on-chain credit to speculative leverage. Conversely, conventional risk-weighted credit on public blockchains exposes borrower salaries, debt obligations, and liquidation cliffs to MEV searchers and permanent surveillance.
            </p>
            <div className="p-5 rounded-xl bg-white border border-[#eaeae5] shadow-sm space-y-2.5">
              <div className="font-bold text-sm text-[#11161a] flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-700" />
                <span>The Horizon Architecture</span>
              </div>
              <p className="text-sm text-[#525f6c] leading-relaxed">
                <strong>Horizon</strong> leverages the <strong>Midnight Dual-Ledger</strong>: sensitive borrower attributes stay inside a password-encrypted browser-local LevelDB witness store, while lender risk thresholds, non-invertible <code>persistentHash</code> commitments, and loan accounting reside publicly on-chain. Compiled under <code>compactc 0.36.1</code> and verified live on Midnight Preview, Horizon lets users interact immediately in-browser or connect Lace + a local Docker Proof Server (<code>:6300</code>) for full hardware ZK proving.
              </p>
            </div>
          </article>

          {/* Section 1: The Trilemma */}
          <article id="trilemma" className="scroll-mt-28 space-y-4">
            <h2 className="font-serif text-2xl sm:text-3xl font-normal text-[#11161a] border-b border-[#eaeae5] pb-3">
              1. The Confidential Underwriting Trilemma
            </h2>
            <p>
              In transparent EVM lending markets (Aave, Compound, MakerDAO), solvency is enforced solely through collateral ratios visible to every validator and searcher:
            </p>
            <div className="p-4 rounded-xl bg-[#f0f0eb] font-mono text-xs sm:text-sm text-center text-[#11161a]">
              Collateral_Deposited &ge; &mu; &times; Loan_Borrowed, &nbsp; where &mu; &isin; [1.25, 2.00]
            </div>
            <ul className="list-disc pl-6 space-y-2 text-sm sm:text-base text-[#424c56]">
              <li><strong>Capital Inefficiency:</strong> Productive borrowers must lock more capital than they draw, blocking working-capital credit.</li>
              <li><strong>Transparent Liquidation Hunting:</strong> Public collateral floors let MEV actors engineer price wicks to force profitable seizures.</li>
              <li><strong>Absence of Private Reputation:</strong> Clean settlement history cannot carry forward across pools without linking real-world identities.</li>
            </ul>
          </article>

          {/* Section 2: Architecture */}
          <article id="architecture" className="scroll-mt-28 space-y-6">
            <h2 className="font-serif text-2xl sm:text-3xl font-normal text-[#11161a] border-b border-[#eaeae5] pb-3">
              2. Dual-Ledger Architecture &amp; State Model
            </h2>
            <p>
              Midnight separates state into a <strong>Private Witness Domain</strong> executed locally by the borrower&apos;s client and a <strong>Public Consensus Ledger</strong> tracking pool rules, commitments, and deterministic loan transitions.
            </p>

            {/* Public vs. Private Matrix Table */}
            <div className="overflow-x-auto rounded-xl border border-[#eaeae5] bg-white shadow-sm">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[#f5f5f0] border-b border-[#eaeae5] text-[#11161a] font-bold">
                  <tr>
                    <th className="p-3.5">Data Attribute</th>
                    <th className="p-3.5">Execution Zone</th>
                    <th className="p-3.5">Cryptographic Type</th>
                    <th className="p-3.5">Chain Visibility</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eaeae5] text-[#424c56]">
                  <tr>
                    <td className="p-3.5 font-medium text-[#11161a]">Borrower Annual Income (I)</td>
                    <td className="p-3.5">Browser LevelDB Witness</td>
                    <td className="p-3.5 font-mono text-xs">Uint&lt;64&gt;</td>
                    <td className="p-3.5"><span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold text-xs">PRIVATE</span></td>
                  </tr>
                  <tr>
                    <td className="p-3.5 font-medium text-[#11161a]">Existing Debt Liabilities (D)</td>
                    <td className="p-3.5">Browser LevelDB Witness</td>
                    <td className="p-3.5 font-mono text-xs">Uint&lt;64&gt;</td>
                    <td className="p-3.5"><span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold text-xs">PRIVATE</span></td>
                  </tr>
                  <tr>
                    <td className="p-3.5 font-medium text-[#11161a]">Debt-to-Income Ratio (DTI)</td>
                    <td className="p-3.5">Browser Witness + ZKIR Proof</td>
                    <td className="p-3.5 font-mono text-xs">Uint&lt;32&gt; bps</td>
                    <td className="p-3.5"><span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold text-xs">PRIVATE</span></td>
                  </tr>
                  <tr>
                    <td className="p-3.5 font-medium text-[#11161a]">Blinding Salt (&rho;)</td>
                    <td className="p-3.5">CSPRNG Browser Witness</td>
                    <td className="p-3.5 font-mono text-xs">Bytes&lt;32&gt;</td>
                    <td className="p-3.5"><span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold text-xs">PRIVATE</span></td>
                  </tr>
                  <tr>
                    <td className="p-3.5 font-medium text-[#11161a]">Snapshot Commitment</td>
                    <td className="p-3.5">Compact Public Ledger</td>
                    <td className="p-3.5 font-mono text-xs">persistentHash(S)</td>
                    <td className="p-3.5"><span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-semibold text-xs">PUBLIC HASH</span></td>
                  </tr>
                  <tr>
                    <td className="p-3.5 font-medium text-[#11161a]">Pool Rules &amp; Liquidity</td>
                    <td className="p-3.5">Compact Public Ledger</td>
                    <td className="p-3.5 font-mono text-xs">Map&lt;Bytes32, Pool&gt;</td>
                    <td className="p-3.5"><span className="px-2 py-0.5 rounded bg-slate-200 text-slate-800 font-semibold text-xs">PUBLIC</span></td>
                  </tr>
                  <tr>
                    <td className="p-3.5 font-medium text-[#11161a]">Loans, Collateral &amp; Repayments</td>
                    <td className="p-3.5">Compact Public Ledger</td>
                    <td className="p-3.5 font-mono text-xs">Uint&lt;64&gt; Accounting</td>
                    <td className="p-3.5"><span className="px-2 py-0.5 rounded bg-slate-200 text-slate-800 font-semibold text-xs">PUBLIC LEDGER</span></td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="p-4 rounded-xl bg-[#f8f8f6] border border-[#eaeae5] text-xs text-[#525f6c] flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-[#11161a] shrink-0 mt-0.5" />
              <span>
                Local private witnesses require a 16+ character mixed-class passphrase (<code>evaluatePrivateStatePassword</code>) and can be exported as audited PBKDF2-SHA256 + AES-256-GCM encrypted backup bundles from Credit Profile.
              </span>
            </div>
          </article>

          {/* Section 3: Mathematics */}
          <article id="mathematics" className="scroll-mt-28 space-y-6">
            <h2 className="font-serif text-2xl sm:text-3xl font-normal text-[#11161a] border-b border-[#eaeae5] pb-3">
              3. Mathematical Formulations &amp; Cross-Multiplication
            </h2>
            <p>
              Field division in SNARK arithmetic circuits requires costly quotient-remainder range checks. Horizon eliminates division entirely by casting every basis-point ratio (1% = 100 bps) into exact <strong>128-bit unsigned cross-multiplication</strong> (<code>Uint&lt;128&gt;</code>) directly verified in Compact ZKIR:
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-white border border-[#eaeae5] shadow-sm space-y-2">
                <div className="font-mono text-xs font-bold text-purple-800 uppercase tracking-wide">1. Snapshot Commitment Binding</div>
                <div className="p-2.5 rounded bg-[#f5f5f0] font-mono text-xs text-[#11161a]">
                  C_S = persistentHash(&lt;I, D, DTI, CR, &rho;&gt;)
                </div>
                <p className="text-xs text-[#525f6c]">
                  <code>requestLoan</code> recomputes the preimage hash from private witness inputs and asserts exact equality with the stored public digest.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-white border border-[#eaeae5] shadow-sm space-y-2">
                <div className="font-mono text-xs font-bold text-amber-800 uppercase tracking-wide">2. DTI Consistency &amp; Ceiling</div>
                <div className="p-2.5 rounded bg-[#f5f5f0] font-mono text-xs text-[#11161a]">
                  (D &times; 10000)<sub>128</sub> &le; (I &times; DTI)<sub>128</sub> &and; DTI &le; DTI_max
                </div>
                <p className="text-xs text-[#525f6c]">
                  Proves declared existing debt cannot exceed the borrower&apos;s attested DTI fraction of annual income.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-white border border-[#eaeae5] shadow-sm space-y-2">
                <div className="font-mono text-xs font-bold text-cyan-800 uppercase tracking-wide">3. Collateral Solvency Check</div>
                <div className="p-2.5 rounded bg-[#f5f5f0] font-mono text-xs text-[#11161a]">
                  (Collateral &times; 10000)<sub>128</sub> &ge; (Loan &times; Claimed_CR)<sub>128</sub>
                </div>
                <p className="text-xs text-[#525f6c]">
                  Guarantees locked collateral meets or exceeds the pool minimum ratio without floating-point rounding drift.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-white border border-[#eaeae5] shadow-sm space-y-2">
                <div className="font-mono text-xs font-bold text-emerald-800 uppercase tracking-wide">4. Principal + Interest Settlement</div>
                <div className="p-2.5 rounded bg-[#f5f5f0] font-mono text-xs text-[#11161a]">
                  (Total_Repaid &times; 10000)<sub>128</sub> &ge; Loan &times; (10000 + Rate_bps)
                </div>
                <p className="text-xs text-[#525f6c]">
                  Validates complete amortization of principal and accrued APR down to the last base unit before collateral release.
                </p>
              </div>
            </div>
          </article>

          {/* Section 4: Compact Circuits */}
          <article id="circuits" className="scroll-mt-28 space-y-6">
            <h2 className="font-serif text-2xl sm:text-3xl font-normal text-[#11161a] border-b border-[#eaeae5] pb-3">
              4. Compact Smart Contract Circuits
            </h2>
            <p>
              Horizon compiles five exported circuits in <code>src/contracts/horizon.compact</code> under <code>compactc 0.36.1</code> with pinned SHA-256 artifact manifests:
            </p>

            <div className="space-y-3">
              {circuitList.map((name, idx) => {
                const meta = HORIZON_CIRCUIT_META[name];
                return (
                  <div
                    key={name}
                    className="p-4 rounded-xl bg-white border border-[#eaeae5] shadow-sm flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-4">
                      <span className="font-mono text-xs px-2.5 py-1 rounded bg-[#11161a] text-white font-bold shrink-0">
                        CIRCUIT {idx + 1}
                      </span>
                      <div>
                        <div className="font-bold text-sm text-[#11161a] flex flex-wrap items-center gap-2">
                          <span className="font-mono">{meta.name}()</span>
                          <span className="text-[11px] font-sans px-2 py-0.5 rounded-full bg-[#f5f5f0] border border-[#eaeae5] text-[#525f6c]">
                            {meta.role}
                          </span>
                        </div>
                        <p className="text-xs text-[#525f6c] mt-1 leading-relaxed">{meta.summary}</p>
                      </div>
                    </div>
                    <div className="text-[11px] font-mono text-[#707e8c] shrink-0 sm:text-right">
                      Writes: {meta.ledgerTargets.join(', ')}
                    </div>
                  </div>
                );
              })}
            </div>
          </article>

          {/* Section 5: Proof Server */}
          <article id="prover" className="scroll-mt-28 space-y-4">
            <h2 className="font-serif text-2xl sm:text-3xl font-normal text-[#11161a] border-b border-[#eaeae5] pb-3">
              5. Proof Server &amp; Local Proving Pipeline
            </h2>
            <p className="text-sm sm:text-base text-[#424c56]">
              Horizon integrates the official Midnight Proof Server (<code>midnightntwrk/proof-server:9.0.2</code>) on loopback port <code>6300</code> so zero-knowledge witness evaluation never exposes financial inputs outside user infrastructure. Users start in the seamless Preview workspace by default and can switch into live Lace + Proof Server signing anytime via <em>&ldquo;Unlock full potential by setting up Docker Proof Server&rdquo;</em>.
            </p>
            <div className="p-4 rounded-xl bg-[#11161a] text-slate-200 font-mono text-xs overflow-x-auto space-y-1.5">
              <div className="text-slate-400"># 1. Start local Ledger v9 Midnight Proof Server</div>
              <div className="text-cyan-400">docker run -d --name midnight-proof-server -p 6300:6300 midnightntwrk/proof-server:9.0.2</div>
              <div className="text-slate-400 pt-2"># 2. Verify compiled artifacts, prover health &amp; Preview chain deployment</div>
              <div className="text-emerald-400">npm run preflight:proof &amp;&amp; npm run verify:deployment &amp;&amp; npm run check:live</div>
              <div className="text-slate-400">&gt;&gt; Confirmed block #327615 • compactc 0.36.1 • Proof Server :6300 ready</div>
            </div>
          </article>

          {/* Section 6: Security */}
          <article id="security" className="scroll-mt-28 space-y-4">
            <h2 className="font-serif text-2xl sm:text-3xl font-normal text-[#11161a] border-b border-[#eaeae5] pb-3">
              6. Security, Privacy &amp; Protocol Scope
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
              <div className="p-5 rounded-xl bg-white border border-[#eaeae5] shadow-sm space-y-2">
                <div className="font-bold text-[#11161a] flex items-center gap-2">
                  <Layers className="w-4 h-4 text-emerald-700" />
                  <span>Verified &amp; Enforced Today</span>
                </div>
                <ul className="list-disc pl-4 space-y-1 text-[#525f6c]">
                  <li>Verified contract deployment on Midnight Preview (<code>block #327615</code>).</li>
                  <li>Compiled ZKIR inequality constraints &amp; pinned SHA-256 manifest checks.</li>
                  <li>Browser-local encrypted LevelDB private state + CSPRNG salt entropy.</li>
                  <li>136+ automated unit, compiler, artifact, and wire-hygiene tests.</li>
                </ul>
              </div>
              <div className="p-5 rounded-xl bg-white border border-[#eaeae5] shadow-sm space-y-2">
                <div className="font-bold text-[#11161a] flex items-center gap-2">
                  <Shield className="w-4 h-4 text-amber-700" />
                  <span>Compact v1 Scope Boundaries</span>
                </div>
                <ul className="list-disc pl-4 space-y-1 text-[#525f6c]">
                  <li>Collateral and pool liquidity track integer ledger balances (shielded <code>coin</code>/<code>send</code> custody lands in v2).</li>
                  <li><code>liquidate()</code> validates caller-supplied timestamps; consensus block clock binding lands in v2.</li>
                  <li>Income &amp; debt rely on self-declared witness commitments pending on-chain ECDSA / zkTLS issuer verification.</li>
                </ul>
              </div>
            </div>
          </article>

          {/* Section 7: Deployment */}
          <article id="deployment" className="scroll-mt-28 space-y-4">
            <h2 className="font-serif text-2xl sm:text-3xl font-normal text-[#11161a] border-b border-[#eaeae5] pb-3">
              7. Verified Preview Deployment Record
            </h2>
            <div className="p-6 rounded-2xl bg-white border border-[#eaeae5] shadow-sm space-y-4 font-mono text-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-[#f0f0eb] gap-2">
                <span className="text-[#707e8c]">Deployment status:</span>
                <span className={deploymentVerified ? 'font-bold text-emerald-700' : 'font-bold text-amber-800'}>
                  {deploymentVerified ? 'VERIFIED ON MIDNIGHT PREVIEW' : 'PENDING CONFIRMATION'}
                </span>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-[#f0f0eb] gap-2">
                <span className="text-[#707e8c]">Contract address:</span>
                {contractAddress ? (
                  <a
                    href={explorerContractUrl(contractAddress)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-cyan-700 hover:underline break-all inline-flex items-center gap-1"
                  >
                    <span>{contractAddress}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                ) : (
                  <span className="text-[#525f6c]">None</span>
                )}
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-[#f0f0eb] gap-2">
                <span className="text-[#707e8c]">Deployment transaction:</span>
                {deployTxHash ? (
                  <a
                    href={explorerTransactionUrl(deployTxHash)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-emerald-700 hover:underline break-all inline-flex items-center gap-1"
                  >
                    <span>{deployTxHash}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                ) : (
                  <span className="text-[#525f6c]">None</span>
                )}
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-[#f0f0eb] gap-2">
                <span className="text-[#707e8c]">Finalized block height:</span>
                <span className="font-bold text-[#11161a]">
                  {displayBlockHeight ? `#${displayBlockHeight}` : 'Unavailable'}
                </span>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-[#707e8c]">Indexer verification source:</span>
                <span className="text-[#525f6c]">
                  {deployment.verification?.source || 'explorer-rest'} • npm run verify:deployment
                </span>
              </div>
            </div>
            <p className="text-xs text-[#707e8c]">
              Canonical deployment telemetry is tracked in <code>src/contracts/deployed-contract.json</code> and independently re-verified via <code>npm run verify:deployment</code> and <code>npm run check:live</code>.
            </p>
          </article>

          {/* Section 8: Comparison */}
          <article id="comparison" className="scroll-mt-28 space-y-4">
            <h2 className="font-serif text-2xl sm:text-3xl font-normal text-[#11161a] border-b border-[#eaeae5] pb-3">
              8. Comparative Matrix: Horizon vs. Legacy DeFi
            </h2>
            <div className="overflow-x-auto rounded-xl border border-[#eaeae5] bg-white shadow-sm">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[#f5f5f0] border-b border-[#eaeae5] text-[#11161a] font-bold">
                  <tr>
                    <th className="p-3.5">Metric</th>
                    <th className="p-3.5 text-cyan-800">Horizon (Midnight)</th>
                    <th className="p-3.5 text-[#525f6c]">Aave v3 (Ethereum)</th>
                    <th className="p-3.5 text-[#525f6c]">Goldfinch / Centrifuge</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eaeae5] text-[#424c56]">
                  <tr>
                    <td className="p-3.5 font-semibold text-[#11161a]">Privacy Model</td>
                    <td className="p-3.5 font-semibold text-emerald-700">Dual-Ledger Zero-Knowledge</td>
                    <td className="p-3.5">100% Public State</td>
                    <td className="p-3.5">Off-Chain KYC Doxxing</td>
                  </tr>
                  <tr>
                    <td className="p-3.5 font-semibold text-[#11161a]">Income / DTI Underwriting</td>
                    <td className="p-3.5 font-semibold text-emerald-700">In-Circuit Inequality Proof</td>
                    <td className="p-3.5">None (Impossible on EVM)</td>
                    <td className="p-3.5">Manual Legal Review</td>
                  </tr>
                  <tr>
                    <td className="p-3.5 font-semibold text-[#11161a]">Sensitive Data Exposure</td>
                    <td className="p-3.5 font-semibold text-emerald-700">0 Bytes (Commitments Only)</td>
                    <td className="p-3.5">Full Position Transparency</td>
                    <td className="p-3.5">Centralized Document Vaults</td>
                  </tr>
                  <tr>
                    <td className="p-3.5 font-semibold text-[#11161a]">Settlement &amp; Liquidation</td>
                    <td className="p-3.5 font-semibold text-emerald-700">Deterministic ZKIR State Rules</td>
                    <td className="p-3.5">Predatory Gas Auctions (MEV)</td>
                    <td className="p-3.5">Off-Chain Legal Proceedings</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </article>

          {/* Section 9: Roadmap */}
          <article id="roadmap" className="scroll-mt-28 space-y-6">
            <h2 className="font-serif text-2xl sm:text-3xl font-normal text-[#11161a] border-b border-[#eaeae5] pb-3">
              9. Research Roadmap &amp; Conclusion
            </h2>
            <p className="text-base text-[#424c56]">
              Horizon establishes that confidential underwriting and public liquidity transparency reinforce each other cleanly on Midnight. Upcoming protocol iterations focus on native shielded custody and cryptographic issuer proofs:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-white border border-[#eaeae5] shadow-sm">
                <div className="font-bold text-[#11161a] mb-1">Native Shielded Escrow</div>
                <p className="text-[#707e8c]">Atomic UTXO custody using Compact <code>coin</code>, <code>receive</code>, and <code>send</code> primitives.</p>
              </div>
              <div className="p-4 rounded-xl bg-white border border-[#eaeae5] shadow-sm">
                <div className="font-bold text-[#11161a] mb-1">zkTLS Issuer Attestations</div>
                <p className="text-[#707e8c]">In-circuit verification of signed payroll &amp; open-banking cashflow envelopes.</p>
              </div>
              <div className="p-4 rounded-xl bg-white border border-[#eaeae5] shadow-sm">
                <div className="font-bold text-[#11161a] mb-1">Recursive Credit Score</div>
                <p className="text-[#707e8c]">On-chain privacy-preserving accumulators unlocking progressively lower collateral floors.</p>
              </div>
            </div>

            {/* Bottom CTA Banner */}
            <div className="p-8 rounded-2xl bg-gradient-to-br from-[#11161a] to-[#1f262d] text-white flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xl">
              <div>
                <h3 className="text-xl font-bold font-serif mb-1">Start Private Underwriting</h3>
                <p className="text-xs sm:text-sm text-slate-300">
                  Commit your encrypted financial snapshot, match verified pools, or connect Docker Proof Server (:6300) for hardware ZK proofs.
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => onNavigate('borrower')}
                  className="px-5 py-2.5 rounded-full bg-white text-[#11161a] font-semibold text-sm hover:bg-slate-100 transition shadow"
                >
                  Open Borrower Studio
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('lender')}
                  className="px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-sm transition"
                >
                  Create Pool
                </button>
              </div>
            </div>
          </article>
        </main>
      </div>

      {/* Footer */}
      <footer className="w-full bg-[#fbfbf9] border-t border-[#eaeae5] py-10">
        <div className="max-w-7xl mx-auto px-6 sm:px-12 flex flex-col sm:flex-row items-center justify-between gap-6 text-sm text-[#525f6c]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('landing')}
              className="font-extrabold tracking-[0.18em] text-[#11161a] uppercase text-base cursor-pointer"
            >
              H O R I Z O N
            </button>
            <span className="text-[#d5d5cf]">|</span>
            <span className="font-medium">Midnight Preview Technical Specification v2.0</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 text-sm font-medium">
            <button type="button" onClick={() => onNavigate('landing')} className="hover:text-[#11161a] transition">Home</button>
            <button type="button" onClick={() => onNavigate('borrower')} className="hover:text-[#11161a] transition">Borrow</button>
            <button type="button" onClick={() => onNavigate('lender')} className="hover:text-[#11161a] transition">Lend</button>
            <button type="button" onClick={() => onNavigate('explorer')} className="hover:text-[#11161a] transition">Explorer</button>
            <button type="button" onClick={() => onNavigate('contract')} className="hover:text-[#11161a] transition">Contract</button>
            {contractAddress && (
              <a
                href={explorerContractUrl(contractAddress)}
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#11161a] transition"
              >
                Deployed Contract
              </a>
            )}
            <a
              href="https://github.com/siddhux9/horizon"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#11161a] transition"
            >
              GitHub
            </a>
            <a
              href="https://x.com/siddhu_3116"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#11161a] transition"
            >
              X (@siddhu_3116)
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
