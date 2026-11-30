export type ErrorRecoveryCategory =
  | 'proof-server-unreachable'
  | 'leveldb-locked'
  | 'network-timeout'
  | 'unknown';

export interface ErrorRecoveryClassification {
  readonly category: ErrorRecoveryCategory;
  readonly hint: string | null;
}

export function classifyInfrastructureError(message: string): ErrorRecoveryClassification;
