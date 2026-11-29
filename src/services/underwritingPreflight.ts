import * as compactRuntime from '@midnight-ntwrk/compact-runtime';
import type { FinancialSnapshot, LendingPool } from '../types/horizon';
import { bytesToHex, hexToBytes } from './ids';

const bytes32Type = new compactRuntime.CompactTypeBytes(32);
const uint64Type = new compactRuntime.CompactTypeUnsignedInteger(18446744073709551615n, 8);
const uint32Type = new compactRuntime.CompactTypeUnsignedInteger(4294967295n, 4);

interface CompactFinancialSnapshot {
  actual_income: bigint;
  existing_debt: bigint;
  computed_dti_ratio: bigint;
  computed_collateral_ratio: bigint;
  salt: Uint8Array;
}

const financialSnapshotCompactType: compactRuntime.CompactType<CompactFinancialSnapshot> = {
  alignment() {
    return uint64Type
      .alignment()
      .concat(
        uint64Type
          .alignment()
          .concat(
            uint32Type
              .alignment()
              .concat(uint32Type.alignment().concat(bytes32Type.alignment()))
          )
      );
  },
  fromValue(value: compactRuntime.Value) {
    return {
      actual_income: uint64Type.fromValue(value),
      existing_debt: uint64Type.fromValue(value),
      computed_dti_ratio: uint32Type.fromValue(value),
      computed_collateral_ratio: uint32Type.fromValue(value),
      salt: bytes32Type.fromValue(value),
    };
  },
  toValue(value: CompactFinancialSnapshot) {
    return uint64Type
      .toValue(value.actual_income)
      .concat(
        uint64Type
          .toValue(value.existing_debt)
          .concat(
            uint32Type
              .toValue(value.computed_dti_ratio)
              .concat(
                uint32Type
                  .toValue(value.computed_collateral_ratio)
                  .concat(bytes32Type.toValue(value.salt))
              )
          )
      );
  },
};

/**
 * Computes the exact Compact `persistentHash<FinancialSnapshot>` commitment
 * matching `horizon.compact`'s `submitFinancialSnapshot` and `requestLoan` circuits.
 */
export function computeCompactSnapshotCommitment(snapshot: FinancialSnapshot): string {
  const saltBytes = hexToBytes(snapshot.salt);
  if (saltBytes.length !== 32) {
    throw new Error('Snapshot salt must be exactly 32 bytes (64 hex characters).');
  }
  const digest = compactRuntime.persistentHash(
    financialSnapshotCompactType,
    {
      actual_income: snapshot.actual_income,
      existing_debt: snapshot.existing_debt,
      computed_dti_ratio: BigInt(snapshot.computed_dti_ratio),
      computed_collateral_ratio: BigInt(snapshot.computed_collateral_ratio),
      salt: saltBytes,
    }
  );
  return `0x${bytesToHex(digest)}`;
}

export interface PreflightCheck {
  readonly id: string;
  readonly label: string;
  readonly passed: boolean;
  readonly detail: string;
  readonly enforcedInCircuit: boolean;
}

export interface UnderwritingPreflightReport {
  readonly eligible: boolean;
  readonly commitment: string;
  readonly checks: PreflightCheck[];
  readonly totalRepaymentOwed: bigint;
}

/**
 * Runs deterministic client-side pre-flight checks before generating a ZK proof
 * or spending tDUST, mirroring every assertion in `horizon.compact`.
 */
export function evaluateUnderwritingPreflight(
  pool: LendingPool,
  snapshot: FinancialSnapshot,
  requestedAmount: bigint,
  collateralDeposit: bigint
): UnderwritingPreflightReport {
  const commitment = computeCompactSnapshotCommitment(snapshot);

  const incomePositive = snapshot.actual_income > 0n;
  const amountPositive = requestedAmount > 0n;
  const liquidityOk = pool.pool_liquidity >= requestedAmount;
  const incomeOk = snapshot.actual_income >= pool.min_income;
  const dtiOk = snapshot.computed_dti_ratio <= pool.max_debt_to_income_bps;
  const crOk = snapshot.computed_collateral_ratio >= pool.min_collateral_ratio_bps;

  const collateralScaled = collateralDeposit * 10000n;
  const requiredCollateralScaled = requestedAmount * BigInt(snapshot.computed_collateral_ratio);
  const collateralConsistent = amountPositive && collateralScaled >= requiredCollateralScaled;

  // Client-side honesty check: ensures claimed DTI matches existing_debt / actual_income.
  const dtiConsistent =
    incomePositive &&
    snapshot.existing_debt * 10000n <= snapshot.actual_income * BigInt(snapshot.computed_dti_ratio);

  const totalRepaymentOwed =
    (requestedAmount * (10000n + BigInt(pool.interest_rate_bps)) + 9999n) / 10000n;

  const checks: PreflightCheck[] = [
    {
      id: 'income_positive',
      label: 'Positive income',
      passed: incomePositive,
      detail: incomePositive ? 'Income > 0' : 'Income must be positive',
      enforcedInCircuit: true,
    },
    {
      id: 'pool_liquidity',
      label: 'Pool liquidity sufficient',
      passed: amountPositive && liquidityOk,
      detail: `${pool.pool_liquidity.toString()} available vs ${requestedAmount.toString()} requested`,
      enforcedInCircuit: true,
    },
    {
      id: 'min_income',
      label: 'Income >= pool floor',
      passed: incomeOk,
      detail: `${snapshot.actual_income.toString()} >= ${pool.min_income.toString()}`,
      enforcedInCircuit: true,
    },
    {
      id: 'max_dti',
      label: 'DTI <= pool ceiling',
      passed: dtiOk,
      detail: `${(snapshot.computed_dti_ratio / 100).toFixed(2)}% <= ${(pool.max_debt_to_income_bps / 100).toFixed(2)}%`,
      enforcedInCircuit: true,
    },
    {
      id: 'min_collateral_ratio',
      label: 'Collateral ratio >= pool minimum',
      passed: crOk,
      detail: `${(snapshot.computed_collateral_ratio / 100).toFixed(2)}% >= ${(pool.min_collateral_ratio_bps / 100).toFixed(2)}%`,
      enforcedInCircuit: true,
    },
    {
      id: 'collateral_consistency',
      label: 'Deposited collateral matches claimed ratio',
      passed: collateralConsistent,
      detail: collateralConsistent
        ? 'Collateral deposit satisfies cross-multiplied ratio check'
        : 'Collateral deposit is too low for claimed ratio',
      enforcedInCircuit: true,
    },
    {
      id: 'dti_consistency',
      label: 'DTI consistent with debt / income',
      passed: dtiConsistent,
      detail: dtiConsistent
        ? 'Claimed DTI matches existing_debt / actual_income'
        : 'Claimed DTI is lower than actual existing_debt / actual_income',
      enforcedInCircuit: false,
    },
  ];

  return {
    eligible: checks.every((c) => c.passed),
    commitment,
    checks,
    totalRepaymentOwed,
  };
}
