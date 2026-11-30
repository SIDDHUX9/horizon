export declare function buildProtocolAuditMarkdown(params?: {
  network?: string;
  contractAddress?: string | null;
  deployTxHash?: string | null;
  blockHeight?: number | null;
  manifestHash?: string;
  metrics?: {
    poolCount?: number;
    totalLiquidity?: bigint | number;
    activeLoanCount?: number;
    activePrincipal?: bigint | number;
    totalCollateralLocked?: bigint | number;
  } | null;
  wireSummary?: {
    totalRequests?: number;
    leakedCount?: number;
  } | null;
  generatedAt?: string;
}): string;

export declare function triggerMarkdownDownload(filename: string, content: string): void;
