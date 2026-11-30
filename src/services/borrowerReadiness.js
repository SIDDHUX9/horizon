/**
 * Computes borrower readiness checklist prior to submitting snapshot commitments
 * or proving loan requests on-chain.
 */

export function evaluateBorrowerReadiness({
  walletConnected = false,
  deploymentVerified = false,
  hasPoolLiquidity = false,
  snapshotEligible = false,
  collateralSufficient = false,
} = {}) {
  const steps = [
    { id: 'deployment', label: 'Verified Horizon contract active on Preview', ready: Boolean(deploymentVerified) },
    { id: 'wallet', label: 'Midnight Lace wallet connected & private state unlocked', ready: Boolean(walletConnected) },
    { id: 'pool', label: 'Selected pool holds sufficient NIGHT liquidity', ready: Boolean(hasPoolLiquidity) },
    { id: 'snapshot', label: 'Private income & DTI snapshot satisfies pool floor', ready: Boolean(snapshotEligible) },
    { id: 'collateral', label: 'Escrow collateral meets pool ratio requirement', ready: Boolean(collateralSufficient) },
  ];
  const passedCount = steps.filter((s) => s.ready).length;
  return {
    allReady: passedCount === steps.length,
    passedCount,
    totalCount: steps.length,
    steps,
  };
}
