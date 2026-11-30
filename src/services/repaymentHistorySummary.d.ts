export interface RepaymentEventLike {
  readonly amount: bigint | number | string;
  readonly timestamp?: bigint | number | string;
}

export interface RepaymentHistorySummary {
  readonly count: number;
  readonly totalRepaid: bigint;
  readonly averageInstallment: bigint;
  readonly largestInstallment: bigint;
  readonly lastRepaidAt: bigint;
  readonly allBeforeDue: boolean;
}

export function summarizeRepaymentHistory(
  repayments: readonly RepaymentEventLike[],
  loanDueTimestamp?: bigint | number | string
): RepaymentHistorySummary;
