/**
 * Aggregates repayment events for a single loan so UI terminals can render
 * cadence, average payment size, and on-time settlement metrics cleanly.
 */
export function summarizeRepaymentHistory(repayments, loanDueTimestamp = 0n) {
  const items = Array.isArray(repayments) ? repayments : [];
  if (items.length === 0) {
    return {
      count: 0,
      totalRepaid: 0n,
      averageInstallment: 0n,
      largestInstallment: 0n,
      lastRepaidAt: 0n,
      allBeforeDue: true,
    };
  }

  let totalRepaid = 0n;
  let largestInstallment = 0n;
  let lastRepaidAt = 0n;
  let allBeforeDue = true;
  const due = BigInt(loanDueTimestamp ?? 0n);

  for (const ev of items) {
    const amount = BigInt(ev?.amount ?? 0n);
    const ts = BigInt(ev?.timestamp ?? 0n);
    totalRepaid += amount;
    if (amount > largestInstallment) largestInstallment = amount;
    if (ts > lastRepaidAt) lastRepaidAt = ts;
    if (due > 0n && ts > due) allBeforeDue = false;
  }

  return {
    count: items.length,
    totalRepaid,
    averageInstallment: totalRepaid / BigInt(items.length),
    largestInstallment,
    lastRepaidAt,
    allBeforeDue,
  };
}
