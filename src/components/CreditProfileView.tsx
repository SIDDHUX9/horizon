import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Download,
  FileKey2,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Upload,
  XCircle,
} from 'lucide-react';
import type { Loan, RepaymentEvent } from '../types/horizon';
import {
  computePrivateCreditProfile,
  createAndSignAttestation,
  verifyAttestationEnvelope,
  encryptPrivateBackup,
  decryptPrivateBackup,
  type AttestationEnvelope,
  type AttestationVerificationResult,
} from '../services/creditScoringCore';
import type { RuntimeMode } from '../services/runtimeMode';
import { SNAPSHOT_SCHEMA_VERSION } from '../services/privateStateExport';
import { validateAttestationEnvelopeShape } from '../services/creditAttestationSchema';
import { auditPayloadForCleartextSecrets } from '../services/snapshotPrivacyAudit';

interface CreditProfileViewProps {
  loans: Loan[];
  repayments: RepaymentEvent[];
  currentCommitment?: string;
  userAddress: string | null;
  runtimeMode: RuntimeMode;
  onNavigateToBorrow?: () => void;
}

const TIER_STYLES: Record<string, string> = {
  Prime: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Gold: 'bg-amber-50 text-amber-900 border-amber-200',
  Silver: 'bg-sky-50 text-sky-900 border-sky-200',
  Bronze: 'bg-orange-50 text-orange-900 border-orange-200',
  Unscored: 'bg-[#f5f5f0] text-[#525f6c] border-[#d5d5cf]',
};

export const CreditProfileView: React.FC<CreditProfileViewProps> = ({
  loans,
  repayments,
  currentCommitment,
  userAddress,
  runtimeMode,
  onNavigateToBorrow,
}) => {
  const profile = useMemo(
    () => computePrivateCreditProfile(loans, repayments, Boolean(currentCommitment)),
    [loans, repayments, currentCommitment]
  );

  // Attestation Studio state
  const [issuerName, setIssuerName] = useState('Deel Global Payroll');
  const [issuerKind, setIssuerKind] = useState<'payroll-sandbox' | 'bank-zktls-sandbox' | 'self-attested'>('payroll-sandbox');
  const [attIncome, setAttIncome] = useState('95000');
  const [attDebt, setAttDebt] = useState('18000');
  const [envelopeJson, setEnvelopeJson] = useState('');
  const [verification, setVerification] = useState<AttestationVerificationResult | null>(null);
  const [attError, setAttError] = useState<string | null>(null);

  // Encrypted Private-State Backup state
  const [backupPassword, setBackupPassword] = useState('');
  const [backupBundle, setBackupBundle] = useState('');
  const [backupStatus, setBackupStatus] = useState<{ ok: boolean; message: string } | null>(null);

  const handleGenerateAttestation = async () => {
    setAttError(null);
    try {
      const envelope = await createAndSignAttestation({
        issuerName,
        issuerKind,
        actualIncome: attIncome,
        existingDebt: attDebt,
      });
      setEnvelopeJson(JSON.stringify(envelope, null, 2));
      const res = await verifyAttestationEnvelope(envelope);
      setVerification(res);
    } catch (err: any) {
      setAttError(err?.message || 'Unable to sign attestation.');
    }
  };

  const handleVerifyPasted = async () => {
    setAttError(null);
    try {
      const parsed = JSON.parse(envelopeJson) as AttestationEnvelope;
      const shape = validateAttestationEnvelopeShape(parsed);
      if (!shape.valid) {
        setVerification(null);
        setAttError(shape.errors.join(' '));
        return;
      }
      const res = await verifyAttestationEnvelope(parsed);
      setVerification(res);
    } catch (err: any) {
      setVerification(null);
      setAttError(err?.message || 'Attestation JSON is invalid.');
    }
  };

  const handleExportBackup = async () => {
    setBackupStatus(null);
    try {
      const payload = {
        account: userAddress || 'unconnected',
        runtimeMode,
        commitment: currentCommitment || null,
        creditScore: profile.score,
        creditTier: profile.tier,
        attestation: envelopeJson ? JSON.parse(envelopeJson) : null,
      };
      const encrypted = await encryptPrivateBackup(payload, backupPassword);
      const privacyAudit = auditPayloadForCleartextSecrets(encrypted, [backupPassword]);
      if (!privacyAudit.safe) {
        throw new Error(privacyAudit.reason);
      }
      setBackupBundle(encrypted);
      setBackupStatus({
        ok: true,
        message: 'Encrypted PBKDF2-SHA256 + AES-256-GCM backup created locally.',
      });
    } catch (err: any) {
      setBackupStatus({ ok: false, message: err?.message || 'Backup export failed.' });
    }
  };

  const handleVerifyRestoreBackup = async () => {
    setBackupStatus(null);
    try {
      const decrypted = await decryptPrivateBackup<{
        creditScore?: number;
        creditTier?: string;
        commitment?: string | null;
        attestation?: AttestationEnvelope | null;
      }>(backupBundle, backupPassword);
      if (decrypted.attestation) {
        setEnvelopeJson(JSON.stringify(decrypted.attestation, null, 2));
        setVerification(await verifyAttestationEnvelope(decrypted.attestation));
      }
      setBackupStatus({
        ok: true,
        message: `Backup decrypted cleanly (Tier: ${decrypted.creditTier || 'Unknown'}, Score: ${decrypted.creditScore ?? 'n/a'}).`,
      });
    } catch (err: any) {
      setBackupStatus({ ok: false, message: err?.message || 'Backup decryption failed.' });
    }
  };

  const scorePct = Math.max(0, Math.min(100, Math.round(((profile.score - 300) / 550) * 100)));

  return (
    <div className="space-y-8 animate-fade-in max-w-7xl mx-auto">
      {/* Header Banner */}
      <div className="p-8 sm:p-10 rounded-3xl bg-white border border-[#eaeae5] shadow-sm space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#f5f5f0] border border-[#d5d5cf] text-xs font-semibold text-[#525f6c]">
          <Lock className="w-3.5 h-3.5 text-[#11161a]" />
          <span>Client-Local Private Credit &amp; Credentials</span>
        </div>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <h1 className="font-serif text-3xl sm:text-4xl font-normal tracking-tight text-[#11161a]">
              Private Credit Profile &amp; Verifiable Attestations
            </h1>
            <p className="text-sm sm:text-base text-[#525f6c] leading-relaxed">
              Computed strictly on your device from settlement history. Sign and verify ECDSA P-256 financial attestations and export password-encrypted backups of your private witness state.
            </p>
          </div>
          {onNavigateToBorrow && (
            <button
              onClick={onNavigateToBorrow}
              className="shrink-0 bg-[#11161a] hover:bg-black text-white font-semibold text-xs sm:text-sm px-6 py-3 rounded-full transition shadow-sm"
            >
              Open Borrower Studio
            </button>
          )}
        </div>
      </div>

      {/* Credit Score & Factors */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 p-6 sm:p-8 rounded-3xl bg-white border border-[#eaeae5] shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#707e8c]">
                Local Credit Score
              </div>
              <div className="text-5xl font-black font-mono text-[#11161a] mt-1">
                {profile.score}
              </div>
              <div className="text-xs text-[#707e8c] mt-1">Range: 300 – 850</div>
            </div>
            <span
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border inline-flex items-center gap-1.5 ${
                TIER_STYLES[profile.tier] || TIER_STYLES.Unscored
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>{profile.tier} Tier</span>
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="w-full h-3 rounded-full bg-[#f5f5f0] overflow-hidden border border-[#eaeae5]">
              <div
                className="h-full bg-[#11161a] transition-all duration-500"
                style={{ width: `${scorePct}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] font-mono text-[#707e8c]">
              <span>300 (High Risk)</span>
              <span>Target Collateral Floor: {(profile.recommendedCollateralFloorBps / 100).toFixed(0)}%</span>
              <span>850 (Prime)</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-[#f8f8f6] border border-[#eaeae5]">
              <div className="text-[#707e8c]">On-Time Rate</div>
              <div className="font-mono font-bold text-lg text-[#11161a] mt-0.5">
                {profile.onTimeRatePct}%
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#f8f8f6] border border-[#eaeae5]">
              <div className="text-[#707e8c]">Settled / Liquidated</div>
              <div className="font-mono font-bold text-lg text-[#11161a] mt-0.5">
                {profile.repaidCount} / {profile.liquidatedCount}
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
            <strong>Scope note:</strong> This score is evaluated locally from {runtimeMode === 'demo' ? 'demo ledger' : 'on-chain'} records. On-chain recursive credit accumulator circuits are planned for the next Compact compiler release.
          </div>
        </div>

        <div className="lg:col-span-7 p-6 sm:p-8 rounded-3xl bg-white border border-[#eaeae5] shadow-sm space-y-4">
          <h2 className="font-serif text-2xl text-[#11161a]">Score Factor Breakdown</h2>
          <div className="space-y-3">
            {profile.factors.map((factor, idx) => (
              <div
                key={idx}
                className="p-4 rounded-2xl bg-[#f8f8f6] border border-[#eaeae5] flex items-start justify-between gap-4"
              >
                <div>
                  <div className="text-sm font-bold text-[#11161a]">{factor.label}</div>
                  <div className="text-xs text-[#525f6c] mt-0.5">{factor.detail}</div>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold shrink-0 ${
                    factor.impact === 'positive'
                      ? 'bg-emerald-100 text-emerald-800'
                      : factor.impact === 'negative'
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {factor.impact.toUpperCase()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Verifiable Financial Attestation & Encrypted Backup */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ECDSA P-256 Attestation Studio */}
        <div className="p-6 sm:p-8 rounded-3xl bg-white border border-[#eaeae5] shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#525f6c]">
            <ShieldCheck className="w-4 h-4 text-[#11161a]" />
            <span>ECDSA P-256 Financial Attestation</span>
          </div>
          <h2 className="font-serif text-2xl text-[#11161a]">
            Sign &amp; Verify Income Credentials
          </h2>
          <p className="text-xs text-[#525f6c] leading-relaxed">
            Demonstrates Web Crypto ECDSA P-256 issuer signing for payroll/zkTLS cashflow attestations. Production issuer trust registries require on-chain key verification.
          </p>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="block">
              <span className="text-[#525f6c] font-semibold">Issuer Label</span>
              <input
                className="mt-1 w-full rounded-xl border border-[#d5d5cf] px-3 py-2 font-mono text-xs"
                value={issuerName}
                onChange={(e) => setIssuerName(e.target.value)}
              />
            </label>
            <label className="block">
              <span className="text-[#525f6c] font-semibold">Issuer Kind</span>
              <select
                className="mt-1 w-full rounded-xl border border-[#d5d5cf] px-3 py-2 font-mono text-xs bg-white"
                value={issuerKind}
                onChange={(e) => setIssuerKind(e.target.value as any)}
              >
                <option value="payroll-sandbox">Verified Payroll Issuer</option>
                <option value="bank-zktls-sandbox">Bank OpenFinance zkTLS</option>
                <option value="self-attested">Self-Attested</option>
              </select>
            </label>
            <label className="block">
              <span className="text-[#525f6c] font-semibold">Verified Income</span>
              <input
                className="mt-1 w-full rounded-xl border border-[#d5d5cf] px-3 py-2 font-mono text-xs"
                value={attIncome}
                onChange={(e) => setAttIncome(e.target.value)}
              />
            </label>
            <label className="block">
              <span className="text-[#525f6c] font-semibold">Existing Debt</span>
              <input
                className="mt-1 w-full rounded-xl border border-[#d5d5cf] px-3 py-2 font-mono text-xs"
                value={attDebt}
                onChange={(e) => setAttDebt(e.target.value)}
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => void handleGenerateAttestation()}
              className="px-4 py-2 rounded-full bg-[#11161a] text-white text-xs font-semibold hover:bg-black transition"
            >
              Generate Signed Attestation
            </button>
            <button
              onClick={() => void handleVerifyPasted()}
              disabled={!envelopeJson}
              className="px-4 py-2 rounded-full border border-[#d5d5cf] bg-white text-[#11161a] text-xs font-semibold hover:bg-[#f5f5f0] disabled:opacity-50 transition"
            >
              Verify Envelope Signature
            </button>
          </div>

          {verification && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                verification.valid
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              {verification.valid ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <XCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{verification.reason}</span>
            </div>
          )}

          {attError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{attError}</span>
            </div>
          )}

          <textarea
            rows={7}
            placeholder="Signed ECDSA P-256 attestation JSON appears here..."
            className="w-full rounded-2xl border border-[#eaeae5] bg-[#f8f8f6] p-3 font-mono text-[11px] text-[#11161a]"
            value={envelopeJson}
            onChange={(e) => setEnvelopeJson(e.target.value)}
          />
        </div>

        {/* Encrypted Private-State Backup */}
        <div className="p-6 sm:p-8 rounded-3xl bg-white border border-[#eaeae5] shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#525f6c]">
            <FileKey2 className="w-4 h-4 text-[#11161a]" />
            <span>PBKDF2-SHA256 + AES-256-GCM</span>
          </div>
          <h2 className="font-serif text-2xl text-[#11161a]">
            Encrypted Private-State Backup
          </h2>
          <p className="text-xs text-[#525f6c] leading-relaxed">
            Browser storage can be cleared. Export an AES-256-GCM encrypted bundle of your commitment, credit tier, and signed attestation—or paste a bundle below to verify recovery.
          </p>

          <label className="block text-xs">
            <span className="text-[#525f6c] font-semibold">Backup Passphrase (min 4 chars)</span>
            <input
              type="password"
              placeholder="Enter encryption passphrase"
              className="mt-1 w-full rounded-xl border border-[#d5d5cf] px-3 py-2 font-mono text-xs"
              value={backupPassword}
              onChange={(e) => setBackupPassword(e.target.value)}
            />
          </label>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => void handleExportBackup()}
              className="px-4 py-2 rounded-full bg-[#11161a] text-white text-xs font-semibold hover:bg-black transition inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Encrypt &amp; Export</span>
            </button>
            <button
              onClick={() => void handleVerifyRestoreBackup()}
              disabled={!backupBundle}
              className="px-4 py-2 rounded-full border border-[#d5d5cf] bg-white text-[#11161a] text-xs font-semibold hover:bg-[#f5f5f0] disabled:opacity-50 transition inline-flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Decrypt &amp; Restore</span>
            </button>
          </div>

          {backupStatus && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                backupStatus.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              {backupStatus.ok ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <ShieldAlert className="w-4 h-4 shrink-0" />
              )}
              <span>{backupStatus.message}</span>
            </div>
          )}

          <textarea
            rows={9}
            placeholder={`Encrypted AES-256-GCM backup bundle JSON (${SNAPSHOT_SCHEMA_VERSION})...`}
            className="w-full rounded-2xl border border-[#eaeae5] bg-[#f8f8f6] p-3 font-mono text-[11px] text-[#11161a]"
            value={backupBundle}
            onChange={(e) => setBackupBundle(e.target.value)}
          />
        </div>
      </div>
    </div>
  );
};
