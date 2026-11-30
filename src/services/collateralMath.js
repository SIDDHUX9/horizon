/**
 * Exact BigInt collateral ratio calculations matching horizon.compact circuit logic.
 */

export function computeCollateralRatioBps(collateralDeposit, requestedAmount) {
  const req = BigInt(requestedAmount ?? 0);
  const col = BigInt(collateralDeposit ?? 0);
  if (req <= 0n || col <= 0n) return 0;
  return Number((col * 10000n) / req);
}

export function minimumRequiredCollateral(requestedAmount, minCollateralRatioBps) {
  const req = BigInt(requestedAmount ?? 0);
  const floor = BigInt(minCollateralRatioBps ?? 0);
  if (req <= 0n || floor <= 0n) return 0n;
  // Ceiling integer division so collateral * 10000n >= requested * floor always passes.
  return (req * floor + 9999n) / 10000n;
}

export function computeCollateralBufferPct(collateralDeposit, requestedAmount, minCollateralRatioBps) {
  const actual = computeCollateralRatioBps(collateralDeposit, requestedAmount);
  const floor = Number(minCollateralRatioBps ?? 0);
  return Math.round(((actual - floor) / 100) * 100) / 100;
}
