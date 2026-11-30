import React, { useMemo, useState } from 'react';
import {
  FileCode2,
  Terminal,
  Copy,
  Check,
  Cpu,
  FileText,
} from 'lucide-react';
import compactSource from '../contracts/horizon.compact?raw';
import dtsSource from '../contracts/compiled/contract/index.d.ts?raw';
import manifestRaw from '../contracts/compiled/compiler/contract-manifest.json?raw';
import { estimateCircuitProofProfile, parseZkirMetrics } from '../services/circuitGasEstimate';
import { getHorizonCircuitMeta } from '../services/circuitSelectorMeta';
import createLendingPoolZkir from '../contracts/compiled/zkir/createLendingPool.zkir?raw';
import submitFinancialSnapshotZkir from '../contracts/compiled/zkir/submitFinancialSnapshot.zkir?raw';
import requestLoanZkir from '../contracts/compiled/zkir/requestLoan.zkir?raw';
import repayLoanZkir from '../contracts/compiled/zkir/repayLoan.zkir?raw';
import liquidateZkir from '../contracts/compiled/zkir/liquidate.zkir?raw';

const ZKIR_BY_CIRCUIT = {
  requestLoan: requestLoanZkir,
  submitFinancialSnapshot: submitFinancialSnapshotZkir,
  createLendingPool: createLendingPoolZkir,
  repayLoan: repayLoanZkir,
  liquidate: liquidateZkir,
} as const;

type CircuitName = keyof typeof ZKIR_BY_CIRCUIT;

export const ContractCodeViewer: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'compact' | 'zkir' | 'dts' | 'manifest'>('compact');
  const [selectedCircuit, setSelectedCircuit] = useState<CircuitName>('requestLoan');
  const [copied, setCopied] = useState(false);

  const manifestInfo = useMemo(() => {
    try {
      const parsed = JSON.parse(manifestRaw);
      return {
        compilerVersion: String(parsed['compiler-version'] || '0.36.1'),
        languageVersion: String(parsed['language-version'] || '0.28.0'),
        runtimeVersion: String(parsed['runtime-version'] || '0.21.0'),
      };
    } catch {
      return { compilerVersion: '0.36.1', languageVersion: '0.28.0', runtimeVersion: '0.21.0' };
    }
  }, []);

  const circuitMeta = useMemo(() => getHorizonCircuitMeta(selectedCircuit), [selectedCircuit]);

  const zkirStats = useMemo(() => {
    try {
      const parsed = JSON.parse(ZKIR_BY_CIRCUIT[selectedCircuit]);
      const instructions = Array.isArray(parsed.instructions) ? parsed.instructions : [];
      const asserts = instructions.filter((i: any) => i?.op === 'assert').length;
      const privateInputs = instructions.filter((i: any) => i?.op === 'private_input').length;
      const metrics = parseZkirMetrics(parsed);
      const profile = estimateCircuitProofProfile(selectedCircuit, metrics.instructionCount);
      return {
        instructionCount: instructions.length,
        assertCount: asserts,
        privateInputCount: privateInputs,
        communicationsCommitment: Boolean(parsed.do_communications_commitment),
        complexityTier: metrics.complexityTier,
        estimatedProofSeconds: profile.estimatedProofSeconds,
      };
    } catch {
      return null;
    }
  }, [selectedCircuit]);

  const activeContent =
    activeTab === 'compact'
      ? compactSource
      : activeTab === 'zkir'
      ? ZKIR_BY_CIRCUIT[selectedCircuit]
      : activeTab === 'dts'
      ? dtsSource
      : manifestRaw;

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-6">
      {/* Editorial Banner */}
      <div className="bg-white border border-[#eaeae5] rounded-3xl p-6 sm:p-8 shadow-sm relative overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-40 mix-blend-multiply pointer-events-none"
          style={{ backgroundImage: "url('/app-banner.jpg')", backgroundPosition: 'center 35%' }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-white via-white/85 to-white/30 pointer-events-none" />

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 relative z-10">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[#525f6c] text-xs font-bold uppercase tracking-wider">
              <FileCode2 className="w-4 h-4 text-[#11161a]" />
              <span>Live Compiled Artifact Inspector</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-[#11161a] tracking-tight">
              Compact Contract, ZKIR &amp; Typed Bindings
            </h2>
            <p className="text-sm text-[#525f6c] max-w-2xl leading-relaxed">
              Directly bundled at build time from <code>src/contracts/horizon.compact</code> and{' '}
              <code>src/contracts/compiled/</code>—zero hardcoded snippets.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-mono shrink-0">
            <span className="px-3.5 py-1.5 rounded-full bg-[#f8f8f6] border border-[#eaeae5] text-[#11161a] font-semibold">
              compactc v{manifestInfo.compilerVersion}
            </span>
            <span className="px-3.5 py-1.5 rounded-full bg-[#f8f8f6] border border-[#eaeae5] text-[#525f6c] font-semibold">
              runtime v{manifestInfo.runtimeVersion}
            </span>
          </div>
        </div>
      </div>

      {/* Code Tabs */}
      <div className="bg-white border border-[#eaeae5] rounded-3xl overflow-hidden shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eaeae5] px-4 sm:px-6 py-3 bg-[#f8f8f6]">
          <div className="flex items-center gap-2 overflow-x-auto">
            <button
              onClick={() => setActiveTab('compact')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition ${
                activeTab === 'compact'
                  ? 'bg-[#11161a] text-white shadow-xs'
                  : 'text-[#525f6c] hover:text-[#11161a] hover:bg-white/60'
              }`}
            >
              <FileCode2 className="w-3.5 h-3.5" />
              <span>horizon.compact</span>
            </button>
            <button
              onClick={() => setActiveTab('zkir')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition ${
                activeTab === 'zkir'
                  ? 'bg-[#11161a] text-white shadow-xs'
                  : 'text-[#525f6c] hover:text-[#11161a] hover:bg-white/60'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>Compiled ZKIR ({selectedCircuit})</span>
            </button>
            <button
              onClick={() => setActiveTab('dts')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition ${
                activeTab === 'dts'
                  ? 'bg-[#11161a] text-white shadow-xs'
                  : 'text-[#525f6c] hover:text-[#11161a] hover:bg-white/60'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>contract/index.d.ts</span>
            </button>
            <button
              onClick={() => setActiveTab('manifest')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition ${
                activeTab === 'manifest'
                  ? 'bg-[#11161a] text-white shadow-xs'
                  : 'text-[#525f6c] hover:text-[#11161a] hover:bg-white/60'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>contract-manifest.json</span>
            </button>
          </div>

          <button
            onClick={() => copyToClipboard(activeContent)}
            className="px-3 py-1.5 rounded-full border border-[#d5d5cf] bg-white hover:bg-[#f5f5f0] text-[#11161a] transition flex items-center gap-1.5 text-xs font-semibold shrink-0 shadow-xs"
            title="Copy Code"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-[#525f6c]" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>

        {activeTab === 'zkir' && (
          <div className="px-4 sm:px-6 py-3 bg-white border-b border-[#eaeae5] flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              {(Object.keys(ZKIR_BY_CIRCUIT) as CircuitName[]).map((circuit) => (
                <button
                  key={circuit}
                  onClick={() => setSelectedCircuit(circuit)}
                  className={`px-3 py-1 rounded-full font-mono text-[11px] transition ${
                    selectedCircuit === circuit
                      ? 'bg-cyan-950 text-cyan-200 font-bold'
                      : 'bg-[#f5f5f0] text-[#525f6c] hover:text-[#11161a]'
                  }`}
                >
                  {circuit}()
                </button>
              ))}
            </div>
            {zkirStats && (
              <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-[#525f6c]">
                {circuitMeta && (
                  <span>Role: <strong className="text-[#11161a]">{circuitMeta.role}</strong></span>
                )}
                <span>Instructions: <strong className="text-[#11161a]">{zkirStats.instructionCount}</strong></span>
                <span>Assertions: <strong className="text-emerald-700">{zkirStats.assertCount}</strong></span>
                <span>Private Inputs: <strong className="text-purple-700">{zkirStats.privateInputCount}</strong></span>
                <span>Tier: <strong className="text-[#11161a]">{zkirStats.complexityTier}</strong> (~{zkirStats.estimatedProofSeconds}s)</span>
              </div>
            )}
          </div>
        )}

        {activeTab === 'zkir' && circuitMeta && (
          <div className="px-4 sm:px-6 py-2 bg-[#fbfbf9] border-b border-[#eaeae5] text-[11px] text-[#525f6c] flex flex-wrap items-center justify-between gap-2">
            <span>{circuitMeta.summary}</span>
            <span className="font-mono text-[#707e8c]">
              Writes: {circuitMeta.ledgerTargets.join(', ')}
            </span>
          </div>
        )}

        {/* Code Content */}
        <div className="p-6 overflow-x-auto bg-[#11161a] text-xs font-mono leading-relaxed max-h-[620px] overflow-y-auto">
          <pre
            className={
              activeTab === 'compact'
                ? 'text-[#e2e8f0]'
                : activeTab === 'zkir'
                ? 'text-cyan-300'
                : activeTab === 'dts'
                ? 'text-sky-200'
                : 'text-emerald-300'
            }
          >
            <code>{activeContent}</code>
          </pre>
        </div>
      </div>
    </div>
  );
};
