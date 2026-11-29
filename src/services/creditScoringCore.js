/**
 * Core cryptographic & scoring primitives for Horizon's Private Credit Score,
 * Verifiable Financial Attestations (ECDSA P-256), and Encrypted Private State
 * Backup (PBKDF2-SHA256 + AES-256-GCM).
 *
 * Uses Web Crypto API (`globalThis.crypto.subtle`) so it runs identically in
 * modern browsers and Node >= 22 tests.
 */

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function bytesToBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(base64) {
  const binary = atob(base64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function toBigInt(val) {
  if (typeof val === 'bigint') return val;
  if (typeof val === 'number') return BigInt(Math.trunc(val));
  if (typeof val === 'string' && val.trim() !== '') return BigInt(val);
  return 0n;
}

/**
 * Computes a deterministic local credit profile (300..850) from loan & repayment
 * history without publishing the score or history to the public ledger.
 */
export function computePrivateCreditProfile(loans = [], repayments = [], hasCommitment = false) {
  let repaidCount = 0;
  let onTimeCount = 0;
  let lateCount = 0;
  let liquidatedCount = 0;
  let activeCount = 0;
  let totalBorrowed = 0n;
  let totalRepaid = 0n;

  const lastRepaymentByLoan = new Map();
  for (const r of repayments) {
    if (!r || !r.loan_id) continue;
    const prev = lastRepaymentByLoan.get(r.loan_id) ?? 0n;
    const ts = toBigInt(r.timestamp);
    if (ts > prev) lastRepaymentByLoan.set(r.loan_id, ts);
  }

  for (const loan of loans) {
    if (!loan) continue;
    totalBorrowed += toBigInt(loan.loan_amount);
    totalRepaid += toBigInt(loan.total_repaid);
    const status = String(loan.status || '').toUpperCase();
    if (status === 'REPAID') {
      repaidCount += 1;
      const lastTs = lastRepaymentByLoan.get(loan.loan_id);
      const due = toBigInt(loan.due_date);
      if (lastTs === undefined || due === 0n || lastTs <= due) {
        onTimeCount += 1;
      } else {
        lateCount += 1;
      }
    } else if (status === 'LIQUIDATED' || status === 'DEFAULTED') {
      liquidatedCount += 1;
    } else if (status === 'ACTIVE') {
      activeCount += 1;
    }
  }

  const totalClosed = repaidCount + liquidatedCount;
  if (totalClosed === 0 && activeCount === 0 && !hasCommitment) {
    return {
      score: 580,
      tier: 'Unscored',
      repaidCount: 0,
      onTimeCount: 0,
      lateCount: 0,
      liquidatedCount: 0,
      activeCount: 0,
      totalBorrowed: 0n,
      totalRepaid: 0n,
      onTimeRatePct: 0,
      recommendedCollateralFloorBps: 15000,
      factors: [
        { label: 'Credit history', impact: 'neutral', detail: 'No closed loans recorded yet' },
      ],
    };
  }

  let score = 600;
  const factors = [];

  if (hasCommitment) {
    score += 20;
    factors.push({
      label: 'Registered commitment',
      impact: 'positive',
      detail: '+20 pts for active financial snapshot commitment',
    });
  }

  if (onTimeCount > 0) {
    const boost = Math.min(180, onTimeCount * 45);
    score += boost;
    factors.push({
      label: 'On-time settlements',
      impact: 'positive',
      detail: `+${boost} pts across ${onTimeCount} on-time repayment(s)`,
    });
  }

  if (lateCount > 0) {
    const boost = Math.min(40, lateCount * 15);
    score += boost;
    factors.push({
      label: 'Late repayments',
      impact: 'neutral',
      detail: `+${boost} pts (${lateCount} settled past due date)`,
    });
  }

  if (totalRepaid >= 50000n) {
    const volumeBonus = totalRepaid >= 250000n ? 50 : 25;
    score += volumeBonus;
    factors.push({
      label: 'Repayment volume',
      impact: 'positive',
      detail: `+${volumeBonus} pts for verified cumulative repayment volume`,
    });
  }

  if (liquidatedCount > 0) {
    const penalty = liquidatedCount * 120;
    score -= penalty;
    factors.push({
      label: 'Liquidations / defaults',
      impact: 'negative',
      detail: `-${penalty} pts across ${liquidatedCount} liquidation event(s)`,
    });
  }

  if (activeCount > 0) {
    factors.push({
      label: 'Active utilization',
      impact: 'neutral',
      detail: `${activeCount} open loan(s) currently monitored`,
    });
  }

  score = Math.max(300, Math.min(850, score));

  let tier = 'Bronze';
  let recommendedCollateralFloorBps = 15000;
  if (score >= 760) {
    tier = 'Prime';
    recommendedCollateralFloorBps = 11000;
  } else if (score >= 700) {
    tier = 'Gold';
    recommendedCollateralFloorBps = 12500;
  } else if (score >= 640) {
    tier = 'Silver';
    recommendedCollateralFloorBps = 13500;
  }

  const onTimeRatePct =
    totalClosed > 0 ? Math.round((onTimeCount / totalClosed) * 100) : 0;

  return {
    score,
    tier,
    repaidCount,
    onTimeCount,
    lateCount,
    liquidatedCount,
    activeCount,
    totalBorrowed,
    totalRepaid,
    onTimeRatePct,
    recommendedCollateralFloorBps,
    factors,
  };
}

function canonicalAttestationPayload(payload) {
  return JSON.stringify({
    version: payload.version,
    issuerName: payload.issuerName,
    issuerKind: payload.issuerKind,
    actualIncome: String(payload.actualIncome),
    existingDebt: String(payload.existingDebt),
    currency: payload.currency,
    issuedAt: payload.issuedAt,
    expiresAt: payload.expiresAt,
    nonce: payload.nonce,
  });
}

/**
 * Generates an ECDSA P-256 keypair and signs a verifiable financial attestation envelope.
 * In production, `issuerKind === 'self-attested'` warns lenders vs trusted zkTLS/payroll issuers.
 */
export async function createAndSignAttestation({
  issuerName,
  issuerKind = 'payroll-sandbox',
  actualIncome,
  existingDebt,
  currency = 'USD-eq',
  validDays = 30,
  nowMs = Date.now(),
}) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Web Crypto SubtleCrypto is required for attestation signing.');
  }

  const keyPair = await subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['sign', 'verify']
  );

  const nonceBytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(nonceBytes);
  const nonce = Array.from(nonceBytes, (b) => b.toString(16).padStart(2, '0')).join('');

  const payload = {
    version: 1,
    issuerName: String(issuerName || 'Horizon Sandbox Payroll Issuer'),
    issuerKind,
    actualIncome: String(actualIncome),
    existingDebt: String(existingDebt),
    currency,
    issuedAt: nowMs,
    expiresAt: nowMs + validDays * 86400 * 1000,
    nonce,
  };

  const encoded = textEncoder.encode(canonicalAttestationPayload(payload));
  const sigBuffer = await subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    keyPair.privateKey,
    encoded
  );
  const publicKeyJwk = await subtle.exportKey('jwk', keyPair.publicKey);

  return {
    payload,
    algorithm: 'ECDSA-P256-SHA256',
    publicKeyJwk,
    signatureBase64: bytesToBase64(new Uint8Array(sigBuffer)),
  };
}

/**
 * Cryptographically verifies an attestation envelope's ECDSA P-256 signature and expiry.
 */
export async function verifyAttestationEnvelope(envelope, nowMs = Date.now()) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    return { valid: false, expired: false, reason: 'Web Crypto unavailable' };
  }
  try {
    if (!envelope?.payload || !envelope?.publicKeyJwk || !envelope?.signatureBase64) {
      return { valid: false, expired: false, reason: 'Malformed attestation envelope' };
    }
    const key = await subtle.importKey(
      'jwk',
      envelope.publicKeyJwk,
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['verify']
    );
    const encoded = textEncoder.encode(canonicalAttestationPayload(envelope.payload));
    const sigBytes = base64ToBytes(envelope.signatureBase64);
    const sigValid = await subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      key,
      sigBytes,
      encoded
    );
    if (!sigValid) {
      return { valid: false, expired: false, reason: 'ECDSA signature verification failed' };
    }
    const expired = nowMs > Number(envelope.payload.expiresAt);
    if (expired) {
      return { valid: false, expired: true, reason: 'Attestation has expired' };
    }
    return { valid: true, expired: false, reason: 'ECDSA P-256 signature verified and active' };
  } catch (err) {
    return {
      valid: false,
      expired: false,
      reason: err instanceof Error ? err.message : 'Verification error',
    };
  }
}

async function deriveAesKey(password, saltBytes, iterations = 100000) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) throw new Error('Web Crypto SubtleCrypto is required.');
  const baseKey = await subtle.importKey(
    'raw',
    textEncoder.encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypts a private-state backup payload using PBKDF2-SHA256 + AES-256-GCM.
 */
export async function encryptPrivateBackup(payload, password) {
  if (!password || password.length < 4) {
    throw new Error('Backup password must be at least 4 characters.');
  }
  const salt = new Uint8Array(16);
  const iv = new Uint8Array(12);
  globalThis.crypto.getRandomValues(salt);
  globalThis.crypto.getRandomValues(iv);

  const key = await deriveAesKey(password, salt);
  const serialized = JSON.stringify(payload, (_, value) =>
    typeof value === 'bigint' ? `${value.toString()}n` : value
  );
  const ciphertext = await globalThis.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    textEncoder.encode(serialized)
  );

  return JSON.stringify(
    {
      format: 'horizon-private-backup-v1',
      kdf: 'PBKDF2-SHA256',
      iterations: 100000,
      cipher: 'AES-256-GCM',
      saltBase64: bytesToBase64(salt),
      ivBase64: bytesToBase64(iv),
      ciphertextBase64: bytesToBase64(new Uint8Array(ciphertext)),
      exportedAt: new Date().toISOString(),
    },
    null,
    2
  );
}

/**
 * Decrypts and validates a Horizon private-state backup bundle.
 */
export async function decryptPrivateBackup(bundleJson, password) {
  let parsed;
  try {
    parsed = JSON.parse(bundleJson);
  } catch {
    throw new Error('Backup file is not valid JSON.');
  }
  if (parsed?.format !== 'horizon-private-backup-v1') {
    throw new Error('Unsupported Horizon backup format.');
  }
  const salt = base64ToBytes(parsed.saltBase64);
  const iv = base64ToBytes(parsed.ivBase64);
  const ciphertext = base64ToBytes(parsed.ciphertextBase64);
  const key = await deriveAesKey(password, salt, Number(parsed.iterations || 100000));

  let plaintext;
  try {
    const buffer = await globalThis.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      ciphertext
    );
    plaintext = textDecoder.decode(buffer);
  } catch {
    throw new Error('Incorrect password or corrupted private-state backup.');
  }

  return JSON.parse(plaintext, (_, value) => {
    if (typeof value === 'string' && /^\d+n$/.test(value)) {
      return BigInt(value.slice(0, -1));
    }
    return value;
  });
}
