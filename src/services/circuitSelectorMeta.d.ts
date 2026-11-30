export type HorizonCircuitName =
  | 'submitFinancialSnapshot'
  | 'createLendingPool'
  | 'requestLoan'
  | 'repayLoan'
  | 'liquidate';

export interface HorizonCircuitMeta {
  readonly name: HorizonCircuitName;
  readonly role: string;
  readonly summary: string;
  readonly ledgerTargets: readonly string[];
}

export const HORIZON_CIRCUIT_META: Record<HorizonCircuitName, HorizonCircuitMeta>;
export function listHorizonCircuits(): HorizonCircuitName[];
export function getHorizonCircuitMeta(circuitName: string): HorizonCircuitMeta | null;
