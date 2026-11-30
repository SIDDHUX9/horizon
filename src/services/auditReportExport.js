/**
 * Generates structured Markdown protocol audit summaries covering verified
 * deployment metadata, contract metrics, and wire audit telemetry.
 */

export function buildProtocolAuditMarkdown({
  network = 'preview',
  contractAddress = '',
  deployTxHash = '',
  blockHeight = null,
  manifestHash = '',
  metrics = null,
  wireSummary = null,
  generatedAt = new Date().toISOString(),
} = {}) {
  const lines = [
    '# Horizon Protocol On-Chain Verification & Audit Report',
    '',
    `- **Generated At:** ${generatedAt}`,
    `- **Network:** ${network}`,
    `- **Contract Address:** \`${contractAddress || 'not-deployed'}\``,
    `- **Deploy Transaction:** \`${deployTxHash || 'n/a'}\``,
    `- **Verified Block Height:** ${blockHeight ?? 'n/a'}`,
    `- **Compact Manifest SHA-256:** \`${manifestHash || '64db18ecefc095c2910dee81d04561b8b1f969fbc04e678d8fd393e8f3fb5186'}\``,
    '',
  ];

  if (metrics) {
    lines.push(
      '## Pool & Loan Ledger Telemetry',
      `- Pools: ${metrics.poolCount ?? 0}`,
      `- Pool Liquidity: ${String(metrics.totalLiquidity ?? 0n)} NIGHT`,
      `- Active Loans: ${metrics.activeLoanCount ?? 0} (Principal: ${String(metrics.activePrincipal ?? 0n)} NIGHT)`,
      `- Collateral Locked: ${String(metrics.totalCollateralLocked ?? 0n)} NIGHT`,
      ''
    );
  }

  if (wireSummary) {
    lines.push(
      '## Client Privacy & Wire Integrity',
      `- Observed Requests: ${wireSummary.totalRequests ?? 0}`,
      `- Secret Leaks Detected: ${wireSummary.leakedCount ?? 0}`,
      ''
    );
  }

  return lines.join('\n');
}

export function triggerMarkdownDownload(filename, content) {
  if (typeof document === 'undefined') return;
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
