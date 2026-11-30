/**
 * Audits exported backup JSON or signed attestation payloads to verify that
 * raw secret values (salt, passphrase, secret tokens) are not leaked in clear text.
 */
export function auditPayloadForCleartextSecrets(serializedPayload, sensitiveValues = []) {
  if (typeof serializedPayload !== 'string' || serializedPayload.trim().length === 0) {
    return {
      safe: false,
      leakedTokens: [],
      reason: 'Payload must be a non-empty JSON string.',
    };
  }

  const leakedTokens = [];
  for (const candidate of sensitiveValues) {
    if (candidate === null || candidate === undefined) continue;
    const token = String(candidate).trim();
    if (token.length < 6) continue;
    if (serializedPayload.includes(token)) {
      leakedTokens.push(token);
    }
  }

  return {
    safe: leakedTokens.length === 0,
    leakedTokens,
    reason:
      leakedTokens.length === 0
        ? 'No cleartext secrets or salts detected in exported payload.'
        : `Detected ${leakedTokens.length} sensitive value(s) in cleartext export.`,
  };
}
