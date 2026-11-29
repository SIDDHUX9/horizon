export interface NetworkAuditEvent {
  readonly id: string;
  readonly timestamp: number;
  readonly method: string;
  readonly url: string;
  readonly status: number;
  readonly ok: boolean;
  readonly requestBytes: number;
  readonly responseBytes: number;
  readonly durationMs: number;
  readonly sensitiveLeakDetected: boolean;
  readonly leakedLabels: string[];
  readonly error?: string;
}

export interface NetworkWireAuditor {
  installOnGlobal(): void;
  wrapFetch(fetchImpl: typeof fetch): typeof fetch;
  registerSensitiveToken(label: string, value: string | bigint | undefined | null): void;
  getEvents(): NetworkAuditEvent[];
  clearEvents(): void;
  subscribe(listener: (events: NetworkAuditEvent[]) => void): () => void;
}

export function scanForSensitiveTokens(
  text: string,
  sensitiveTokens: ReadonlyArray<{ label: string; value: string }>
): string[];

export function createNetworkWireAuditor(): NetworkWireAuditor;

export const networkWireAuditor: NetworkWireAuditor;
