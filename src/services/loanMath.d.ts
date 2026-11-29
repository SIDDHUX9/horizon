export interface InstallmentItem {
  readonly index: number;
  readonly amount: bigint;
  readonly offsetSeconds: bigint;
}

export interface InstallmentPlan {
  readonly principal: bigint;
  readonly totalInterest: bigint;
  readonly totalDue: bigint;
  readonly installments: InstallmentItem[];
}

export interface PoolRiskTier {
  readonly label: 'Conservative' | 'Balanced' | 'High Yield';
  readonly tone: 'emerald' | 'sky' | 'amber';
}

export function calculateTotalDue(
  loanAmount: bigint | number | string,
  interestRateBps: number
): bigint;

export function calculateRemainingDue(
  loanAmount: bigint | number | string,
  interestRateBps: number,
  totalRepaid: bigint | number | string
): bigint;

export function calculateRepaymentProgressPct(
  loanAmount: bigint | number | string,
  interestRateBps: number,
  totalRepaid: bigint | number | string
): number;

export function calculateInstallmentPlan(
  loanAmount: bigint | number | string,
  interestRateBps: number,
  termSeconds: bigint | number | string,
  count?: number
): InstallmentPlan;

export function calculateTermElapsedPct(
  startTime: bigint | number | string,
  dueDate: bigint | number | string,
  currentTime: bigint | number | string
): number;

export function classifyPoolRiskTier(pool: {
  min_collateral_ratio_bps?: number;
  max_debt_to_income_bps?: number;
  interest_rate_bps?: number;
}): PoolRiskTier;
