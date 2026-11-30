export interface ReadinessStep {
  id: string;
  label: string;
  ready: boolean;
}

export declare function evaluateBorrowerReadiness(input?: {
  walletConnected?: boolean;
  deploymentVerified?: boolean;
  hasPoolLiquidity?: boolean;
  snapshotEligible?: boolean;
  collateralSufficient?: boolean;
}): {
  allReady: boolean;
  passedCount: number;
  totalCount: number;
  steps: ReadinessStep[];
};
