import test from 'node:test';
import assert from 'node:assert/strict';
import { buildProtocolAuditMarkdown } from '../src/services/auditReportExport.js';

test('buildProtocolAuditMarkdown formats verified deployment, metrics, and wire audit sections', () => {
  const md = buildProtocolAuditMarkdown({
    network: 'preview',
    contractAddress: '0x' + 'a'.repeat(64),
    deployTxHash: '0x' + 'b'.repeat(64),
    blockHeight: 327615,
    metrics: {
      poolCount: 2,
      totalLiquidity: 100000n,
      activeLoanCount: 1,
      activePrincipal: 40000n,
      totalCollateralLocked: 60000n,
    },
    wireSummary: { totalRequests: 4, leakedCount: 0 },
    generatedAt: '2026-11-30T00:00:00.000Z',
  });
  assert.match(md, /# Horizon Protocol On-Chain Verification & Audit Report/);
  assert.match(md, /Verified Block Height:\*\* 327615/);
  assert.match(md, /Pool Liquidity: 100000 NIGHT/);
  assert.match(md, /Secret Leaks Detected: 0/);
});
