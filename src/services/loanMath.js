/**
 * Shared deterministic loan, interest, amortization, and risk-tier math
 * aligned with horizon.compact's integer basis-point arithmetic.
 */

function toBigInt(val) {
  if (typeof val === 'bigint') return val;
  if (typeof val === 'number') return BigInt(Math.trunc(val));
  if (typeof val === 'string' && /^\d+$/.test(val.trim())) return BigInt(val.trim());
  return 0n;
}

/**
 * Computes exact total repayment due matching `repayLoan()` in horizon.compact:
 * total_repaid * 10000 >= loan_amount * (10000 + interest_rate_bps).
 */
export function calculateTotalDue(loanAmount, interestRateBps) {
  const principal = toBigInt(loanAmount);
  const rate = BigInt(Math.max(0, Math.trunc(Number(interestRateBps) || 0)));
  if (principal <= 0n) return 0n;
  return (principal * (10000n + rate) + 9999n) / 10000n;
}

export function calculateRemainingDue(loanAmount, interestRateBps, totalRepaid) {
  const totalDue = calculateTotalDue(loanAmount, interestRateBps);
  const repaid = toBigInt(totalRepaid);
  return totalDue > repaid ? totalDue - repaid : 0n;
}

export function calculateRepaymentProgressPct(loanAmount, interestRateBps, totalRepaid) {
  const totalDue = calculateTotalDue(loanAmount, interestRateBps);
  if (totalDue <= 0n) return 100;
  const repaid = toBigInt(totalRepaid);
  const pct = Number((repaid * 10000n) / totalDue) / 100;
  return Math.max(0, Math.min(100, pct));
}

/**
 * Generates an equal-installment schedule with final-installment rounding adjustment
 * so the sum of installments matches `calculateTotalDue` exactly.
 */
export function calculateInstallmentPlan(loanAmount, interestRateBps, termSeconds, count = 4) {
  const totalDue = calculateTotalDue(loanAmount, interestRateBps);
  const principal = toBigInt(loanAmount);
  const totalInterest = totalDue > principal ? totalDue - principal : 0n;
  const installmentsCount = Math.max(1, Math.min(24, Math.trunc(count)));
  const term = toBigInt(termSeconds);
  const intervalSeconds = term > 0n ? term / BigInt(installmentsCount) : 0n;

  const baseAmount = totalDue / BigInt(installmentsCount);
  const remainder = totalDue % BigInt(installmentsCount);

  const installments = [];
  for (let i = 1; i <= installmentsCount; i += 1) {
    const amount = i === installmentsCount ? baseAmount + remainder : baseAmount;
    installments.push({
      index: i,
      amount,
      offsetSeconds: intervalSeconds * BigInt(i),
    });
  }

  return {
    principal,
    totalInterest,
    totalDue,
    installments,
  };
}

export function calculateTermElapsedPct(startTime, dueDate, currentTime) {
  const start = toBigInt(startTime);
  const due = toBigInt(dueDate);
  const now = toBigInt(currentTime);
  if (due <= start) return now >= due ? 100 : 0;
  if (now <= start) return 0;
  if (now >= due) return 100;
  return Math.max(0, Math.min(100, Number(((now - start) * 10000n) / (due - start)) / 100));
}

export function classifyPoolRiskTier(pool) {
  const minCr = Number(pool?.min_collateral_ratio_bps || 0);
  const maxDti = Number(pool?.max_debt_to_income_bps || 0);
  const apr = Number(pool?.interest_rate_bps || 0);

  if (minCr >= 16000 && maxDti <= 3500) {
    return { label: 'Conservative', tone: 'emerald' };
  }
  if (apr >= 900 || maxDti >= 4500 || minCr <= 12500) {
    return { label: 'High Yield', tone: 'amber' };
  }
  return { label: 'Balanced', tone: 'sky' };
}
