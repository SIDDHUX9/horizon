export declare function validateAttestationEnvelopeShape(envelope: unknown): {
  valid: boolean;
  errors: string[];
};

export declare function isAttestationExpired(expiresAtMs: number, nowMs?: number): boolean;
