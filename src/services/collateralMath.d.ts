export declare function computeCollateralRatioBps(
  collateralDeposit: bigint | number,
  requestedAmount: bigint | number
): number;

export declare function minimumRequiredCollateral(
  requestedAmount: bigint | number,
  minCollateralRatioBps: number | bigint
): bigint;

export declare function computeCollateralBufferPct(
  collateralDeposit: bigint | number,
  requestedAmount: bigint | number,
  minCollateralRatioBps: number
): number;
