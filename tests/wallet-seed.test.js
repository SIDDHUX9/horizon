import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import {
  normalizeLaceMnemonic,
  parseHexSeed,
  loadEnvFile,
  resolveWalletSeedFromEnv,
} from '../scripts/lib/wallet-seed.js';

const SAMPLE_MNEMONIC =
  'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';

test('normalizeLaceMnemonic reorders numbered column-sorted Lace words', () => {
  const colSorted =
    '01. abandon 04. abandon 07. abandon 10. abandon 02. abandon 05. abandon 08. abandon 11. abandon 03. abandon 06. abandon 09. abandon 12. about';
  const normalized = normalizeLaceMnemonic(colSorted);
  assert.equal(normalized.wordCount, 12);
  assert.equal(normalized.reordered, true);
  assert.equal(normalized.phrase, SAMPLE_MNEMONIC);
});

test('resolveWalletSeedFromEnv derives standard 64-byte BIP-39 seed from MIDNIGHT_MNEMONIC', () => {
  const res = resolveWalletSeedFromEnv({ MIDNIGHT_MNEMONIC: SAMPLE_MNEMONIC });
  assert.equal(res.isHexKeyFallback, false);
  assert.equal(res.masterSeed.length, 64);
  assert.match(res.sourceLabel, /MIDNIGHT_MNEMONIC \(12 BIP-39 words -> 64-byte seed\)/);
  // Standard BIP-39 vector (empty passphrase) prefix for abandon x11 + about:
  assert.equal(
    Buffer.from(res.masterSeed).toString('hex').slice(0, 16),
    '5eb00bbddcf06908'
  );
});

test('resolveWalletSeedFromEnv prefers MIDNIGHT_MNEMONIC over MIDNIGHT_COIN_KEY and validates hex', () => {
  const coinOnly = resolveWalletSeedFromEnv({
    MIDNIGHT_COIN_KEY: '0x' + 'ab'.repeat(32),
  });
  assert.equal(coinOnly.isHexKeyFallback, true);
  assert.equal(coinOnly.masterSeed.length, 32);

  assert.throws(() => parseHexSeed('abcd', 'MIDNIGHT_SEED'), /64 or 128 hex/);
});

test('loadEnvFile reads quoted multiline MIDNIGHT_MNEMONIC without overwriting existing env', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'horizon-env-'));
  const envPath = path.join(tmpDir, '.env');
  fs.writeFileSync(
    envPath,
    'MIDNIGHT_MNEMONIC="01. abandon 02. abandon 03. abandon 04. abandon\n05. abandon 06. abandon 07. abandon 08. abandon\n09. abandon 10. abandon 11. abandon 12. about"\n',
    'utf8'
  );

  const prev = process.env.MIDNIGHT_MNEMONIC;
  delete process.env.MIDNIGHT_MNEMONIC;
  try {
    loadEnvFile(envPath);
    const { phrase } = normalizeLaceMnemonic(process.env.MIDNIGHT_MNEMONIC);
    assert.equal(phrase, SAMPLE_MNEMONIC);
  } finally {
    if (prev !== undefined) process.env.MIDNIGHT_MNEMONIC = prev;
    else delete process.env.MIDNIGHT_MNEMONIC;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
