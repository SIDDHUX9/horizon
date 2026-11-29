/**
 * Client-side parameter validation matching horizon.compact circuit constraints
 * so invalid inputs are caught before proving or requesting wallet signatures.
 */

export function validateCreatePoolInput({
  depositAmount,
  minIncome,
  maxDtiBps,
  minCollateralRatioBps,
  interestRateBps,
  termDurationSeconds,
}) {
  const errors = [];
  if (BigInt(depositAmount ?? 0) <= 0n) errors.push('Deposit amount must be greater than 0 NIGHT.');
  if (BigInt(minIncome ?? 0) <= 0n) errors.push('Minimum borrower income floor must be positive.');
  if (Number(maxDtiBps) <= 0 || Number(maxDtiBps) > 10000) {
    errors.push('Max DTI ceiling must be between 1 and 10000 bps (0.01% - 100%).');
  }
  if (Number(minCollateralRatioBps) < 10000) {
    errors.push('Minimum collateral ratio floor must be at least 10000 bps (100%).');
  }
  if (Number(interestRateBps) <= 0 || Number(interestRateBps) > 10000) {
    errors.push('Interest rate must be between 1 and 10000 bps.');
  }
  if (BigInt(termDurationSeconds ?? 0) < 60n) {
    errors.push('Loan term duration must be at least 60 seconds.');
  }
  return { valid: errors.length === 0, errors };
}

export function validateLoanRequestInput({
  requestedAmount,
  collateralDeposit,
  poolLiquidity,
  minCollateralRatioBps,
}) {
  const errors = [];
  const req = BigInt(requestedAmount ?? 0);
  const col = BigInt(collateralDeposit ?? 0);
  const liq = BigInt(poolLiquidity ?? 0);
  const minCr = BigInt(minCollateralRatioBps ?? 10000);

  if (req <= 0n) errors.push('Requested loan principal must be greater than 0.');
  if (col <= 0n) errors.push('Collateral deposit must be greater than 0.');
  if (req > liq) errors.push('Requested amount exceeds available pool liquidity.');
  if (req > 0n && col * 10000n < req * minCr) {
    errors.push(`Collateral ratio is below pool minimum (${Number(minCr) / 100}%).`);
  }
  return { valid: errors.length === 0, errors };
}

export function validateRepayInput({ repayAmount, remainingDue }) {
  const errors = [];
  const amt = BigInt(repayAmount ?? 0);
  const due = BigInt(remainingDue ?? 0);
  if (amt <= 0n) errors.push('Repayment amount must be positive.');
  if (due <= 0n) errors.push('Loan has no remaining balance due.');
  return { valid: errors.length === 0, errors };
}
