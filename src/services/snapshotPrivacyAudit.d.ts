export interface PayloadPrivacyAudit {
  readonly safe: boolean;
  readonly leakedTokens: string[];
  readonly reason: string;
}

export function auditPayloadForCleartextSecrets(
  serializedPayload: string,
  sensitiveValues?: readonly (string | bigint | number | null | undefined)[]
): PayloadPrivacyAudit;
