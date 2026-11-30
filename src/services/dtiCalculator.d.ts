export declare function computeDtiBps(
  existingDebt: bigint | number,
  actualIncome: bigint | number
): number;

export declare function maxAllowedDebtForIncome(
  actualIncome: bigint | number,
  maxDtiBps: number | bigint
): bigint;

export declare function classifyDtiBand(dtiBps: number): string;
