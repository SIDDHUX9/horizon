import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Coins,
  FileLock2,
  Landmark,
  Receipt,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { explorerContractUrl, explorerTransactionUrl } from '../services/explorerUrls';
import { formatProviderError } from '../services/errorFormat';
import { calculateProtocolMetrics } from '../services/portfolioAnalytics';
import { validateCreatePoolInput } from '../services/poolValidation';
import { createTxHistoryStore, type StoredTxRecord } from '../services/txHistoryStore';
import { evaluateBorrowerReadiness } from '../services/borrowerReadiness';
import { generateBlindingSaltHex } from '../services/saltGenerator';
import { computeCollateralRatioBps, minimumRequiredCollateral } from '../services/collateralMath';
import { computeDtiBps } from '../services/dtiCalculator';
import { evaluateUnderwritingPreflight } from '../services/underwritingPreflight';
import type {
  FinancialSnapshot,
  LendingPool,
  Loan,
  ZKProofTrace,
} from '../types/horizon';

interface ProductionCircuitPanelProps {
  readonly pools: LendingPool[];
  readonly loans: Loan[];
  readonly contractAddress: string;
  readonly blockHeight: number;
  readonly userAddress: string;
  readonly userNightBalance: bigint;
  readonly focusSection?: 'lender' | 'borrower' | 'loans' | 'liquidate';
  readonly onCreatePool: (params: {
    deposit_amount: bigint;
    min_income: bigint;
    max_debt_to_income_bps: number;
    min_collateral_ratio_bps: number;
    interest_rate_bps: number;
    term_duration: bigint;
  }) => Promise<void>;
  readonly onSnapshotSubmitted: (
    borrower: string,
    snapshot: FinancialSnapshot
  ) => Promise<string>;
  readonly onRequestLoan: (params: {
    pool_id: string;
    borrower: string;
    requested_amount: bigint;
    collateral_deposit: bigint;
    snapshot_witness: FinancialSnapshot;
  }) => Promise<ZKProofTrace>;
  readonly onRepayLoan: (loanId: string, amount: bigint) => Promise<boolean>;
  readonly onLiquidate: (loanId: string) => Promise<void>;
}

function formatUnits(value: bigint): string {
  return (Number(value) / 1_000_000).toLocaleString(undefined, {
    maximumFractionDigits: 2,
  });
}

function safeBigIntInput(value: string): bigint {
  try {
    const clean = value.trim();
    if (!clean || !/^\d+$/.test(clean)) return 0n;
    return BigInt(clean);
  } catch {
    return 0n;
  }
}

const inputClass =
  'mt-1 w-full rounded-xl border border-[#d5d5cf] bg-white px-3 py-2 font-mono text-xs text-[#11161a] outline-none focus:border-[#11161a]';
const buttonClass =
  'w-full rounded-full bg-[#11161a] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-50';

export const ProductionCircuitPanel: React.FC<ProductionCircuitPanelProps> = ({
  pools,
  loans,
  contractAddress,
  blockHeight,
  userAddress,
  userNightBalance,
  focusSection,
  onCreatePool,
  onSnapshotSubmitted,
  onRequestLoan,
  onRepayLoan,
  onLiquidate,
}) => {
  const txStore = useMemo(() => createTxHistoryStore(), []);
  const [recentTxs, setRecentTxs] = useState<StoredTxRecord[]>(() =>
    txStore.list(contractAddress)
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [lastTx, setLastTx] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [snapshotSalt, setSnapshotSalt] = useState<string>(() => generateBlindingSaltHex());
  const [snapshotIncome, setSnapshotIncome] = useState('60000');
  const [snapshotDebt, setSnapshotDebt] = useState('10000');
  const [autoComputeRatios, setAutoComputeRatios] = useState(true);
  const [manualDti, setManualDti] = useState('1667');
  const [manualCollateral, setManualCollateral] = useState('15000');
  const [poolDeposit, setPoolDeposit] = useState('100000');
  const [poolMinIncome, setPoolMinIncome] = useState('50000');
  const [poolMaxDti, setPoolMaxDti] = useState('4000');
  const [poolMinCollateral, setPoolMinCollateral] = useState('15000');
  const [poolInterest, setPoolInterest] = useState('600');
  const [poolTermDays, setPoolTermDays] = useState('30');
  const [loanPoolId, setLoanPoolId] = useState(pools[0]?.pool_id || '');
  const [loanAmount, setLoanAmount] = useState('50000');
  const [loanCollateral, setLoanCollateral] = useState('75000');
  const [repayLoanId, setRepayLoanId] = useState(loans[0]?.loan_id || '');
  const [repayAmount, setRepayAmount] = useState('10000');
  const [liquidateLoanId, setLiquidateLoanId] = useState(loans[0]?.loan_id || '');

  // Keep <select> values synchronized when on-chain pools/loans arrive asynchronously.
  useEffect(() => {
    if (pools.length > 0 && !pools.some((p) => p.pool_id === loanPoolId)) {
      setLoanPoolId(pools[0].pool_id);
    }
  }, [pools, loanPoolId]);

  useEffect(() => {
    if (loans.length > 0 && !loans.some((l) => l.loan_id === repayLoanId)) {
      setRepayLoanId(loans[0].loan_id);
    }
    if (loans.length > 0 && !loans.some((l) => l.loan_id === liquidateLoanId)) {
      setLiquidateLoanId(loans[0].loan_id);
    }
  }, [loans, repayLoanId, liquidateLoanId]);

  const computedDtiBps = useMemo(
    () => computeDtiBps(safeBigIntInput(snapshotDebt), safeBigIntInput(snapshotIncome)),
    [snapshotIncome, snapshotDebt]
  );

  const computedCrBps = useMemo(
    () => computeCollateralRatioBps(safeBigIntInput(loanCollateral), safeBigIntInput(loanAmount)),
    [loanAmount, loanCollateral]
  );

  const effectiveDti = autoComputeRatios ? computedDtiBps : Number(manualDti || '0');
  const effectiveCr = autoComputeRatios ? computedCrBps : Number(manualCollateral || '0');

  const currentSnapshot = (): FinancialSnapshot => ({
    actual_income: safeBigIntInput(snapshotIncome),
    existing_debt: safeBigIntInput(snapshotDebt),
    computed_dti_ratio: effectiveDti,
    computed_collateral_ratio: effectiveCr,
    salt: snapshotSalt,
  });

  const selectedPool = useMemo(
    () => pools.find((p) => p.pool_id === loanPoolId) || pools[0] || null,
    [pools, loanPoolId]
  );

  const preflight = useMemo(() => {
    if (!selectedPool) return null;
    try {
      return evaluateUnderwritingPreflight(
        selectedPool,
        {
          actual_income: safeBigIntInput(snapshotIncome),
          existing_debt: safeBigIntInput(snapshotDebt),
          computed_dti_ratio: effectiveDti,
          computed_collateral_ratio: effectiveCr,
          salt: snapshotSalt,
        },
        safeBigIntInput(loanAmount),
        safeBigIntInput(loanCollateral)
      );
    } catch {
      return null;
    }
  }, [selectedPool, snapshotIncome, snapshotDebt, effectiveDti, effectiveCr, snapshotSalt, loanAmount, loanCollateral]);

  const borrowerReadiness = useMemo(
    () =>
      evaluateBorrowerReadiness({
        walletConnected: Boolean(userAddress),
        deploymentVerified: Boolean(contractAddress),
        hasPoolLiquidity: Boolean(
          selectedPool && selectedPool.pool_liquidity >= safeBigIntInput(loanAmount)
        ),
        snapshotEligible: Boolean(preflight?.eligible),
        collateralSufficient: Boolean(
          selectedPool &&
            safeBigIntInput(loanAmount) > 0n &&
            safeBigIntInput(loanCollateral) * 10000n >=
              safeBigIntInput(loanAmount) * BigInt(selectedPool.min_collateral_ratio_bps)
        ),
      }),
    [userAddress, contractAddress, selectedPool, loanAmount, loanCollateral, preflight]
  );

  const run = async (label: string, action: () => Promise<void>) => {
    setBusy(label);
    setErrorBanner(null);
    try {
      await action();
    } catch (err: any) {
      setErrorBanner(formatProviderError(err, `Circuit call ${label}() failed.`));
    } finally {
      setBusy(null);
    }
  };

  const protocolMetrics = useMemo(
    () => calculateProtocolMetrics(pools, loans),
    [pools, loans]
  );

  const poolFormValidation = useMemo(
    () =>
      validateCreatePoolInput({
        depositAmount: safeBigIntInput(poolDeposit),
        minIncome: safeBigIntInput(poolMinIncome),
        maxDtiBps: Number(poolMaxDti),
        minCollateralRatioBps: Number(poolMinCollateral),
        interestRateBps: Number(poolInterest),
        termDurationSeconds: safeBigIntInput(poolTermDays) * 86400n,
      }),
    [poolDeposit, poolMinIncome, poolMaxDti, poolMinCollateral, poolInterest, poolTermDays]
  );

  const highlightRing = (section: ProductionCircuitPanelProps['focusSection']) =>
    focusSection === section ? 'ring-2 ring-[#11161a]/15 border-[#11161a]' : 'border-[#eaeae5]';

  return (
    <div className="space-y-6 animate-fade-in">
      <section className="p-6 sm:p-8 rounded-3xl bg-white border border-[#eaeae5] shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
              <Activity className="w-3.5 h-3.5" />
              Verified contract attached
            </div>
            <h1 className="font-serif text-3xl font-normal text-[#11161a] mt-1">
              Production Protocol Console
            </h1>
          </div>
          <div className="text-right text-xs font-mono text-[#707e8c]">
            <div>Block #{blockHeight || 'pending'}</div>
            <div>Available: {formatUnits(userNightBalance)} NIGHT</div>
            <div>Pools: {protocolMetrics.poolCount} • Active Loans: {protocolMetrics.activeLoanCount}</div>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="rounded-2xl border border-[#eaeae5] bg-[#f8f8f6] px-3.5 py-2.5">
            <div className="text-[10px] uppercase tracking-wider text-[#707e8c]">Pool Liquidity</div>
            <div className="font-mono font-bold text-[#11161a] mt-0.5">{protocolMetrics.totalLiquidity.toLocaleString()}</div>
          </div>
          <div className="rounded-2xl border border-[#eaeae5] bg-[#f8f8f6] px-3.5 py-2.5">
            <div className="text-[10px] uppercase tracking-wider text-[#707e8c]">Active Principal</div>
            <div className="font-mono font-bold text-[#11161a] mt-0.5">{protocolMetrics.activePrincipal.toLocaleString()}</div>
          </div>
          <div className="rounded-2xl border border-[#eaeae5] bg-[#f8f8f6] px-3.5 py-2.5">
            <div className="text-[10px] uppercase tracking-wider text-[#707e8c]">Collateral Locked</div>
            <div className="font-mono font-bold text-[#11161a] mt-0.5">{protocolMetrics.totalCollateralLocked.toLocaleString()}</div>
          </div>
          <div className="rounded-2xl border border-[#eaeae5] bg-[#f8f8f6] px-3.5 py-2.5">
            <div className="text-[10px] uppercase tracking-wider text-[#707e8c]">Weighted APR</div>
            <div className="font-mono font-bold text-[#11161a] mt-0.5">{(protocolMetrics.weightedAvgAprBps / 100).toFixed(2)}%</div>
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[#f8f8f6] border border-[#eaeae5] flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] uppercase tracking-wider text-[#707e8c] font-semibold">
              Contract
            </div>
            <div className="font-mono text-xs break-all text-[#11161a]">{contractAddress}</div>
          </div>
          <a
            href={explorerContractUrl(contractAddress)}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-semibold text-[#11161a] underline"
          >
            View on Explorer
          </a>
        </div>
        {errorBanner && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-mono text-rose-900 break-all">
            {errorBanner}
          </div>
        )}
        {lastTx && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-mono text-emerald-900 break-all">
            Last submitted transaction: {lastTx}. Confirm settlement on the indexer before treating it as final.
          </div>
        )}
        {recentTxs.length > 0 && (
          <div className="p-3.5 rounded-2xl bg-[#f8f8f6] border border-[#eaeae5] space-y-1.5 text-xs">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#525f6c]">
              Session Submitted Transactions ({recentTxs.length})
            </div>
            <div className="space-y-1">
              {recentTxs.slice(0, 4).map((entry) => (
                <div key={entry.txId} className="flex items-center justify-between gap-2 font-mono text-[11px]">
                  <span className="truncate text-[#11161a]">
                    {entry.circuit}() — {entry.txId.slice(0, 14)}…
                  </span>
                  <a
                    href={explorerTransactionUrl(entry.txId)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-emerald-800 underline shrink-0"
                  >
                    Explorer
                  </a>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          className={`p-6 rounded-3xl bg-white border shadow-sm space-y-4 ${highlightRing('lender')}`}
          onSubmit={(event) => {
            event.preventDefault();
            void run('createLendingPool', async () => {
              await onCreatePool({
                deposit_amount: safeBigIntInput(poolDeposit),
                min_income: safeBigIntInput(poolMinIncome),
                max_debt_to_income_bps: Number(poolMaxDti),
                min_collateral_ratio_bps: Number(poolMinCollateral),
                interest_rate_bps: Number(poolInterest),
                term_duration: safeBigIntInput(poolTermDays) * 86400n,
              });
            });
          }}
        >
          <h2 className="font-serif text-xl text-[#11161a] flex items-center gap-2">
            <Coins className="w-4 h-4" /> Create lending pool
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs">Deposit<input className={inputClass} value={poolDeposit} onChange={(e) => setPoolDeposit(e.target.value)} /></label>
            <label className="text-xs">Min income<input className={inputClass} value={poolMinIncome} onChange={(e) => setPoolMinIncome(e.target.value)} /></label>
            <label className="text-xs">Max DTI (bps)<input className={inputClass} value={poolMaxDti} onChange={(e) => setPoolMaxDti(e.target.value)} /></label>
            <label className="text-xs">Min collateral (bps)<input className={inputClass} value={poolMinCollateral} onChange={(e) => setPoolMinCollateral(e.target.value)} /></label>
            <label className="text-xs">Interest (bps)<input className={inputClass} value={poolInterest} onChange={(e) => setPoolInterest(e.target.value)} /></label>
            <label className="text-xs">Term (days)<input className={inputClass} value={poolTermDays} onChange={(e) => setPoolTermDays(e.target.value)} /></label>
          </div>
          {!poolFormValidation.valid && (
            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
              {poolFormValidation.errors[0]}
            </div>
          )}
          <button className={buttonClass} disabled={busy !== null || !poolFormValidation.valid}>
            {busy === 'createLendingPool' ? 'Submitting…' : 'Submit createLendingPool'}
          </button>
        </form>

        <form
          className={`p-6 rounded-3xl bg-white border shadow-sm space-y-4 ${highlightRing('borrower')}`}
          onSubmit={(event) => {
            event.preventDefault();
            void run('submitFinancialSnapshot', async () => {
              const snapshot = currentSnapshot();
              const txId = await onSnapshotSubmitted(userAddress, snapshot);
              setSnapshotSalt(snapshot.salt);
              setLastTx(txId);
              setRecentTxs(
                txStore.add({
                  txId,
                  circuit: 'submitFinancialSnapshot',
                  contractAddress,
                  blockHeight,
                })
              );
            });
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif text-xl text-[#11161a] flex items-center gap-2">
              <FileLock2 className="w-4 h-4" /> Submit snapshot commitment
            </h2>
            <label className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#525f6c] cursor-pointer">
              <input
                type="checkbox"
                checked={autoComputeRatios}
                onChange={(e) => setAutoComputeRatios(e.target.checked)}
              />
              Auto ratios
            </label>
          </div>
          <p className="text-xs text-[#525f6c]">
            Values stay in encrypted private state. Only the Compact <code>persistentHash</code> commitment is published.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs">Actual income<input className={inputClass} value={snapshotIncome} onChange={(e) => setSnapshotIncome(e.target.value)} /></label>
            <label className="text-xs">Existing debt<input className={inputClass} value={snapshotDebt} onChange={(e) => setSnapshotDebt(e.target.value)} /></label>
            <label className="text-xs">
              DTI (bps)
              <input
                className={inputClass}
                value={autoComputeRatios ? String(computedDtiBps) : manualDti}
                disabled={autoComputeRatios}
                onChange={(e) => setManualDti(e.target.value)}
              />
            </label>
            <label className="text-xs">
              Collateral ratio (bps)
              <input
                className={inputClass}
                value={autoComputeRatios ? String(computedCrBps) : manualCollateral}
                disabled={autoComputeRatios}
                onChange={(e) => setManualCollateral(e.target.value)}
              />
            </label>
          </div>
          <button className={buttonClass} disabled={busy !== null}>
            {busy === 'submitFinancialSnapshot' ? 'Submitting…' : 'Submit submitFinancialSnapshot'}
          </button>
        </form>

        <form
          className={`p-6 rounded-3xl bg-white border shadow-sm space-y-4 ${highlightRing('borrower')}`}
          onSubmit={(event) => {
            event.preventDefault();
            void run('requestLoan', async () => {
              const trace = await onRequestLoan({
                pool_id: loanPoolId,
                borrower: userAddress,
                requested_amount: safeBigIntInput(loanAmount),
                collateral_deposit: safeBigIntInput(loanCollateral),
                snapshot_witness: currentSnapshot(),
              });
              setLastTx(trace.tx_hash || null);
              if (trace.tx_hash) {
                setRecentTxs(
                  txStore.add({
                    txId: trace.tx_hash,
                    circuit: 'requestLoan',
                    contractAddress,
                    blockHeight,
                  })
                );
              }
            });
          }}
        >
          <h2 className="font-serif text-xl text-[#11161a] flex items-center gap-2">
            <Landmark className="w-4 h-4" /> Request loan
          </h2>
          <label className="text-xs block">
            Pool
            <select className={inputClass} value={loanPoolId} onChange={(e) => setLoanPoolId(e.target.value)}>
              {pools.map((pool) => (
                <option key={pool.pool_id} value={pool.pool_id}>
                  {pool.pool_id.slice(0, 12)}… (Liq: {pool.pool_liquidity.toString()} | APR: {(pool.interest_rate_bps / 100).toFixed(2)}%)
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs">Requested amount<input className={inputClass} value={loanAmount} onChange={(e) => setLoanAmount(e.target.value)} /></label>
            <label className="text-xs">
              Collateral deposit
              <input className={inputClass} value={loanCollateral} onChange={(e) => setLoanCollateral(e.target.value)} />
              {selectedPool && (
                <span className="text-[10px] font-mono text-[#707e8c]">
                  Min: {minimumRequiredCollateral(safeBigIntInput(loanAmount), selectedPool.min_collateral_ratio_bps).toString()}
                </span>
              )}
            </label>
          </div>

          {preflight && (
            <div className="p-3.5 rounded-2xl bg-[#f8f8f6] border border-[#eaeae5] space-y-2 text-xs">
              <div className="flex items-center justify-between font-semibold text-[#11161a]">
                <span>Local ZK Pre-Flight Audit</span>
                <span className={preflight.eligible ? 'text-emerald-700' : 'text-rose-700'}>
                  {preflight.eligible ? 'All Checks Pass' : 'Will Fail Circuit'}
                </span>
              </div>
              <div className="space-y-1">
                {preflight.checks.map((check) => (
                  <div key={check.id} className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="flex items-center gap-1.5 text-[#424c56]">
                      {check.passed ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                      )}
                      <span>{check.label}</span>
                    </span>
                    <span className="font-mono text-[#707e8c] truncate">{check.detail}</span>
                  </div>
                ))}
              </div>
              <div className="pt-1 border-t border-[#eaeae5] font-mono text-[10px] text-[#707e8c] break-all">
                Compact persistentHash: {preflight.commitment}
              </div>
              <div className="pt-1 text-[10px] font-mono text-[#525f6c]">
                Readiness: {borrowerReadiness.passedCount}/{borrowerReadiness.totalCount} checks ready
              </div>
            </div>
          )}

          <button className={buttonClass} disabled={busy !== null || pools.length === 0}>
            {busy === 'requestLoan' ? 'Submitting…' : 'Submit requestLoan'}
          </button>
        </form>

        <div className="space-y-6">
          <form
            className={`p-6 rounded-3xl bg-white border shadow-sm space-y-4 ${highlightRing('loans')}`}
            onSubmit={(event) => {
              event.preventDefault();
              void run('repayLoan', async () => {
                await onRepayLoan(repayLoanId, safeBigIntInput(repayAmount));
              });
            }}
          >
            <h2 className="font-serif text-xl text-[#11161a] flex items-center gap-2">
              <Receipt className="w-4 h-4" /> Repay loan
            </h2>
            <label className="text-xs block">
              Loan
              <select className={inputClass} value={repayLoanId} onChange={(e) => setRepayLoanId(e.target.value)}>
                {loans.map((loan) => (
                  <option key={loan.loan_id} value={loan.loan_id}>
                    {loan.loan_id.slice(0, 12)}… ({loan.status} | Repaid {loan.total_repaid.toString()}/{loan.loan_amount.toString()})
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs block">Repayment amount<input className={inputClass} value={repayAmount} onChange={(e) => setRepayAmount(e.target.value)} /></label>
            <button className={buttonClass} disabled={busy !== null || loans.length === 0}>
              {busy === 'repayLoan' ? 'Submitting…' : 'Submit repayLoan'}
            </button>
          </form>

          <form
            className={`p-6 rounded-3xl bg-white border shadow-sm space-y-4 ${highlightRing('liquidate')}`}
            onSubmit={(event) => {
              event.preventDefault();
              void run('liquidate', async () => {
                await onLiquidate(liquidateLoanId);
              });
            }}
          >
            <h2 className="font-serif text-xl text-[#11161a] flex items-center gap-2">
              <ShieldAlert className="w-4 h-4" /> Liquidate overdue loan
            </h2>
            <label className="text-xs block">
              Loan
              <select className={inputClass} value={liquidateLoanId} onChange={(e) => setLiquidateLoanId(e.target.value)}>
                {loans.map((loan) => (
                  <option key={loan.loan_id} value={loan.loan_id}>
                    {loan.loan_id.slice(0, 12)}… ({loan.status} | Collateral {loan.collateral_locked.toString()})
                  </option>
                ))}
              </select>
            </label>
            <button className={buttonClass} disabled={busy !== null || loans.length === 0}>
              {busy === 'liquidate' ? 'Submitting…' : 'Submit liquidate'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
};
