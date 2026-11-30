export const DEFAULT_PROOF_SERVER_URL: string;
export const DEFAULT_PROOF_SERVER_PORT: number;

export function normalizeProofServerUrl(rawUrl?: string | null): string;
export function isLoopbackProofServer(url: string): boolean;
export function getProofServerDockerCommand(port?: number): string;
