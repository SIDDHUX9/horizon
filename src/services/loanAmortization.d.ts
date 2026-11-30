export interface RepaymentTranche {
  tranche: number;
  amount: bigint;
  cumulativeAfter: bigint;
}

export declare function computeAccruedInterest(
  principal: bigint | number,
  interestRateBps: number,
  elapsedSeconds: bigint | number,
  termSeconds: bigint | number
): bigint;

export declare function buildRepaymentSchedule(params: {
  principal: bigint | number;
  interestRateBps: number;
  alreadyRepaid?: bigint | number;
  installments?: number;
}): RepaymentTranche[];

export declare function estimatePayoffSavings(
  principal: bigint | number,
  interestRateBps: number,
  totalRepaid?: bigint | number
): {
  totalDue: bigint;
  remainingToPayoff: bigint;
  interestComponent: bigint;
  cleared: boolean;
};
