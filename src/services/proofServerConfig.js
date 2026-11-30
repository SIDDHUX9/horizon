export const DEFAULT_PROOF_SERVER_URL = 'http://127.0.0.1:6300';
export const DEFAULT_PROOF_SERVER_PORT = 6300;

/**
 * Validates and normalizes a local or remote Midnight proof server URL.
 * Rejects non-HTTP(S) schemes and falls back cleanly on empty inputs.
 */
export function normalizeProofServerUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string' || rawUrl.trim().length === 0) {
    return DEFAULT_PROOF_SERVER_URL;
  }
  const trimmed = rawUrl.trim();
  const parsed = new URL(trimmed);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`Unsupported proof server protocol "${parsed.protocol}"; expected http: or https:.`);
  }
  return parsed.origin + parsed.pathname.replace(/\/+$/, '');
}

/**
 * Checks whether a proof server URI resolves to localhost/loopback.
 */
export function isLoopbackProofServer(url) {
  try {
    const { hostname } = new URL(normalizeProofServerUrl(url));
    return hostname === '127.0.0.1' || hostname === 'localhost' || hostname === '::1';
  } catch {
    return false;
  }
}

/**
 * Returns the canonical Docker command for launching the Midnight proof server.
 */
export function getProofServerDockerCommand(port = DEFAULT_PROOF_SERVER_PORT) {
  const safePort = Number.isInteger(port) && port > 0 && port <= 65535 ? port : DEFAULT_PROOF_SERVER_PORT;
  return `docker run -d --name midnight-proof-server -p ${safePort}:6300 midnightntwrk/proof-server:9.0.2`;
}
