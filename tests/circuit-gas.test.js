import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  parseZkirMetrics,
  estimateCircuitProofProfile,
} from '../src/services/circuitGasEstimate.js';

const dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(dir, '..');

test('parseZkirMetrics analyzes live compiled requestLoan.zkir instructions', () => {
  const raw = fs.readFileSync(path.join(root, 'src/contracts/compiled/zkir/requestLoan.zkir'), 'utf8');
  const metrics = parseZkirMetrics(raw);
  assert.ok(metrics.instructionCount > 0);
  assert.ok(['Compact', 'Medium', 'High'].includes(metrics.complexityTier));
  assert.ok(metrics.recommendedTimeoutMs >= 15000);
  assert.ok(metrics.recommendedTtlSeconds >= 300);
});

test('parseZkirMetrics falls back gracefully on malformed input', () => {
  const fallback = parseZkirMetrics('{invalid-json');
  assert.equal(fallback.complexityTier, 'Unknown');
  assert.equal(fallback.instructionCount, 0);
});

test('estimateCircuitProofProfile computes DUST buffer and proof time', () => {
  const profile = estimateCircuitProofProfile('requestLoan', 300);
  assert.equal(profile.circuitName, 'requestLoan');
  assert.ok(profile.estimatedProofSeconds >= 2);
  assert.ok(profile.recommendedDustMarginSpecks > 0n);
});
