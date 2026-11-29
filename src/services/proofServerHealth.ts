export interface ProofServerHealth {
  readonly reachable: boolean;
  readonly url: string;
  readonly status?: number;
  readonly latencyMs: number;
}

const DEFAULT_PROOF_SERVER_URL = 'http://127.0.0.1:6300';

/**
 * Probes the local Midnight proof server (`docker compose up -d horizon-proof-server`)
 * without failing when running remotely or when the container is stopped.
 */
export async function checkLocalProofServer(
  url = DEFAULT_PROOF_SERVER_URL
): Promise<ProofServerHealth> {
  const started = Date.now();
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(2500) });
    return {
      reachable: true,
      url,
      status: response.status,
      latencyMs: Date.now() - started,
    };
  } catch {
    return {
      reachable: false,
      url,
      latencyMs: Date.now() - started,
    };
  }
}
