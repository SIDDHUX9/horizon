import fs from 'fs';
import crypto from 'crypto';

/**
 * Normalizes a BIP-39 or numbered Lace recovery phrase (`01. word1 02. word2 ...`)
 * into a canonical lowercase space-separated phrase ordered by word index.
 */
export function normalizeLaceMnemonic(raw) {
  const unquoted = String(raw ?? '')
    .trim()
    .replace(/^["']+/, '')
    .replace(/["']+$/, '')
    .trim();

  const numberedMatches = Array.from(unquoted.matchAll(/\b(\d{1,2})\.\s*([a-zA-Z]+)\b/g));
  if (numberedMatches.length >= 12) {
    const ordered = numberedMatches
      .map((m) => ({ idx: Number.parseInt(m[1], 10), word: m[2].toLowerCase() }))
      .sort((a, b) => a.idx - b.idx);
    const reordered = ordered.some(
      (item, pos) => item.idx !== Number.parseInt(numberedMatches[pos][1], 10)
    );
    return {
      phrase: ordered.map((item) => item.word).join(' '),
      wordCount: ordered.length,
      reordered,
    };
  }

  const words = unquoted
    .replace(/\b\d{1,2}\.\s*/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim().toLowerCase())
    .filter(Boolean);

  return {
    phrase: words.join(' '),
    wordCount: words.length,
    reordered: false,
  };
}

/**
 * Parses a hex seed/key (32-byte or 64-byte, optional 0x prefix).
 */
export function parseHexSeed(raw, varName) {
  const clean = String(raw ?? '').trim().replace(/^0x/i, '');
  if (!/^[0-9a-fA-F]+$/.test(clean) || (clean.length !== 64 && clean.length !== 128)) {
    throw new Error(`${varName} must be 64 or 128 hex characters (got ${clean.length}).`);
  }
  return Uint8Array.from(Buffer.from(clean, 'hex'));
}

/**
 * Loads `.env` entries into `process.env` without overwriting existing vars,
 * including multiline values (such as a multi-line Lace 24-word backup).
 */
export function loadEnvFile(envPath) {
  if (!envPath || !fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  let currentKey = null;
  let currentValue = '';
  let quoteChar = null;

  const commit = () => {
    if (!currentKey) return;
    const trimmed = currentValue.trim();
    const unquoted =
      quoteChar && trimmed.startsWith(quoteChar) && trimmed.endsWith(quoteChar)
        ? trimmed.slice(1, -1)
        : trimmed.replace(/^["']+/, '').replace(/["']+$/, '');
    if (!process.env[currentKey]) {
      process.env[currentKey] = unquoted;
    }
    currentKey = null;
    currentValue = '';
    quoteChar = null;
  };

  for (const line of lines) {
    if (quoteChar) {
      currentValue += `\n${line}`;
      if (line.trimEnd().endsWith(quoteChar)) {
        commit();
      }
      continue;
    }

    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;

    currentKey = line.slice(0, eq).trim();
    const rhs = line.slice(eq + 1);
    const rhsTrim = rhs.trim();
    if (
      (rhsTrim.startsWith('"') && !rhsTrim.slice(1).includes('"')) ||
      (rhsTrim.startsWith("'") && !rhsTrim.slice(1).includes("'"))
    ) {
      quoteChar = rhsTrim[0];
      currentValue = rhs;
    } else {
      currentValue = rhs;
      commit();
    }
  }
  commit();
}

/**
 * Resolves the wallet master seed from env vars in priority order:
 * MIDNIGHT_MNEMONIC > MIDNIGHT_SEED > MIDNIGHT_WALLET_SEED > MIDNIGHT_COIN_KEY.
 */
export function resolveWalletSeedFromEnv(env = process.env) {
  const rawMnemonic = env.MIDNIGHT_MNEMONIC?.trim();
  if (rawMnemonic) {
    const { phrase, wordCount, reordered } = normalizeLaceMnemonic(rawMnemonic);
    if (![12, 15, 18, 21, 24].includes(wordCount) || !/^[a-z ]+$/.test(phrase)) {
      throw new Error(
        `MIDNIGHT_MNEMONIC parsed ${wordCount} words; expected 12, 15, 18, 21, or 24 English BIP-39 words.`
      );
    }
    const seed = crypto.pbkdf2Sync(
      phrase.normalize('NFKD'),
      'mnemonic'.normalize('NFKD'),
      2048,
      64,
      'sha512'
    );
    return {
      masterSeed: Uint8Array.from(seed),
      sourceLabel: `MIDNIGHT_MNEMONIC (${wordCount} BIP-39 words${reordered ? `, column-sorted 01..${wordCount}` : ''} -> 64-byte seed)`,
      isHexKeyFallback: false,
    };
  }

  for (const key of ['MIDNIGHT_SEED', 'MIDNIGHT_WALLET_SEED']) {
    const val = env[key]?.trim();
    if (val) {
      const seed = parseHexSeed(val, key);
      return {
        masterSeed: seed,
        sourceLabel: `${key} (${seed.length}-byte hex seed)`,
        isHexKeyFallback: false,
      };
    }
  }

  const coinKey = env.MIDNIGHT_COIN_KEY?.trim();
  if (coinKey) {
    const seed = parseHexSeed(coinKey, 'MIDNIGHT_COIN_KEY');
    return {
      masterSeed: seed,
      sourceLabel: `MIDNIGHT_COIN_KEY (${seed.length}-byte hex fallback)`,
      isHexKeyFallback: true,
    };
  }

  throw new Error(
    'No Midnight credential found in .env. Set MIDNIGHT_MNEMONIC (12/24-word Lace phrase), MIDNIGHT_SEED, or MIDNIGHT_COIN_KEY.'
  );
}
