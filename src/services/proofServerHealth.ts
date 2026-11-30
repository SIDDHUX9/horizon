import { DEFAULT_PROOF_SERVER_URL, normalizeProofServerUrl } from './proofServerConfig';

export interface ProofServerHealth {
  readonly reachable: boolean;
  readonly url: string;
  readonly status?: number;
  readonly latencyMs: number;
}

/**
 * Probes the local Midnight proof server (`docker compose up -d horizon-proof-server`)
 * without failing when running remotely or when the container is stopped.
 */
export async function checkLocalProofServer(
  url = DEFAULT_PROOF_SERVER_URL
): Promise<ProofServerHealth> {
  const normalizedUrl = normalizeProofServerUrl(url);
  const started = Date.now();
  try {
    const response = await fetch(normalizedUrl, { signal: AbortSignal.timeout(2500) });
    return {
      reachable: true,
      url: normalizedUrl,
      status: response.status,
      latencyMs: Date.now() - started,
    };
  } catch {
    return {
      reachable: false,
      url: normalizedUrl,
      latencyMs: Date.now() - started,
    };
  }
}
