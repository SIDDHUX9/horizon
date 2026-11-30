import type { Loan } from '../types/horizon';

export declare function computeLoanHealthFactor(
  loan: Loan,
  currentTimeSeconds?: bigint
): {
  ratioPct: number;
  status: string;
  isOverdue: boolean;
};

export declare function classifyBorrowerRiskBand(
  dtiBps: number,
  collateralRatioBps: number
): 'Prime' | 'Standard' | 'Elevated';

export declare function summarizeSystemHealth(
  loans?: Loan[],
  currentTimeSeconds?: bigint
): {
  activeCount: number;
  healthyCount: number;
  liquidatableCount: number;
};
