export type CreditTier = 'Unscored' | 'Bronze' | 'Silver' | 'Gold' | 'Prime';

export interface CreditScoreFactor {
  readonly label: string;
  readonly impact: 'positive' | 'neutral' | 'negative';
  readonly detail: string;
}

export interface PrivateCreditProfile {
  readonly score: number;
  readonly tier: CreditTier;
  readonly repaidCount: number;
  readonly onTimeCount: number;
  readonly lateCount: number;
  readonly liquidatedCount: number;
  readonly activeCount: number;
  readonly totalBorrowed: bigint;
  readonly totalRepaid: bigint;
  readonly onTimeRatePct: number;
  readonly recommendedCollateralFloorBps: number;
  readonly factors: CreditScoreFactor[];
}

export interface AttestationPayload {
  readonly version: number;
  readonly issuerName: string;
  readonly issuerKind: 'payroll-sandbox' | 'bank-zktls-sandbox' | 'self-attested';
  readonly actualIncome: string;
  readonly existingDebt: string;
  readonly currency: string;
  readonly issuedAt: number;
  readonly expiresAt: number;
  readonly nonce: string;
}

export interface AttestationEnvelope {
  readonly payload: AttestationPayload;
  readonly algorithm: 'ECDSA-P256-SHA256';
  readonly publicKeyJwk: JsonWebKey;
  readonly signatureBase64: string;
}

export interface AttestationVerificationResult {
  readonly valid: boolean;
  readonly expired: boolean;
  readonly reason: string;
}

export function computePrivateCreditProfile(
  loans?: ReadonlyArray<{
    loan_id?: string;
    loan_amount?: bigint | number | string;
    total_repaid?: bigint | number | string;
    due_date?: bigint | number | string;
    status?: string;
  }>,
  repayments?: ReadonlyArray<{
    loan_id?: string;
    timestamp?: bigint | number | string;
  }>,
  hasCommitment?: boolean
): PrivateCreditProfile;

export function createAndSignAttestation(input: {
  issuerName?: string;
  issuerKind?: 'payroll-sandbox' | 'bank-zktls-sandbox' | 'self-attested';
  actualIncome: string | bigint | number;
  existingDebt: string | bigint | number;
  currency?: string;
  validDays?: number;
  nowMs?: number;
}): Promise<AttestationEnvelope>;

export function verifyAttestationEnvelope(
  envelope: AttestationEnvelope,
  nowMs?: number
): Promise<AttestationVerificationResult>;

export function encryptPrivateBackup<T>(payload: T, password: string): Promise<string>;
export function decryptPrivateBackup<T = unknown>(bundleJson: string, password: string): Promise<T>;
