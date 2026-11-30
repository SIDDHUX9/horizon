export interface NormalizedContractEvent {
  address: string;
  actionType: string;
  entryPoint: string | null;
  txHash: string;
  blockHeight: number;
  timestamp: number;
}

export declare function normalizeIndexerActions(actions?: unknown[]): NormalizedContractEvent[];
export declare function filterActionsByType(
  events?: NormalizedContractEvent[],
  actionType?: string
): NormalizedContractEvent[];
export declare function summarizeTimelineStats(events?: NormalizedContractEvent[]): {
  total: number;
  byType: Record<string, number>;
  minBlock: number | null;
  maxBlock: number | null;
};
