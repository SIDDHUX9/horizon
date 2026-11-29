export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export declare function validateCreatePoolInput(params: {
  depositAmount: bigint | number | string;
  minIncome: bigint | number | string;
  maxDtiBps: number;
  minCollateralRatioBps: number;
  interestRateBps: number;
  termDurationSeconds: bigint | number | string;
}): ValidationResult;

export declare function validateLoanRequestInput(params: {
  requestedAmount: bigint | number | string;
  collateralDeposit: bigint | number | string;
  poolLiquidity: bigint | number | string;
  minCollateralRatioBps: number;
}): ValidationResult;

export declare function validateRepayInput(params: {
  repayAmount: bigint | number | string;
  remainingDue: bigint | number | string;
}): ValidationResult;
