export const SNAPSHOT_SCHEMA_VERSION = 'horizon-snapshot/v1';

export interface PrivateSnapshotPayload {
  actual_income: bigint;
  existing_debt: bigint;
  computed_dti_ratio: number;
  computed_collateral_ratio: number;
  salt: string;
}

export declare function validatePrivateSnapshotBounds(snapshot: unknown): {
  valid: boolean;
  errors: string[];
  normalizedSalt?: string;
};

export declare function serializePrivateSnapshot(
  snapshot: PrivateSnapshotPayload,
  meta?: { exportedAt?: string; network?: string }
): string;

export declare function parsePrivateSnapshot(jsonText: string): {
  schema: string;
  exportedAt: string | null;
  network: string;
  snapshot: PrivateSnapshotPayload;
};
