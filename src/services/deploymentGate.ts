import deploymentRecord from '../contracts/deployed-contract.json';

export interface DeploymentRecord {
  network: string;
  deploymentStatus: string;
  verifiedOnChain: boolean;
  contractAddress: string | null;
  deployTxHash: string | null;
  blockHeight?: number | null;
  timestamp?: string;
  verification?: {
    verifiedOnChain?: boolean;
    status?: string;
    contractFoundOnChain: boolean;
    transactionFoundOnChain: boolean;
    contractDeployedByTransaction: boolean;
    checkedAt?: string;
    indexer?: string;
  };
}

const record = deploymentRecord as unknown as DeploymentRecord;

export class DeploymentNotVerifiedError extends Error {
  constructor(reason: string) {
    super(`Circuit calls are disabled: ${reason}. Run npm run verify:deployment for details.`);
    this.name = 'DeploymentNotVerifiedError';
  }
}

function normalizeHex64(value: string | null | undefined): string | null {
  if (!value) return null;
  const clean = value.trim().replace(/^0x/i, '').toLowerCase();
  return /^[0-9a-f]{64}$/.test(clean) ? clean : null;
}

/**
 * Pure validation helper for a deployment record. Useful both at runtime and in
 * unit tests against records produced by `confirm-deployment.js`.
 */
export function assertVerifiedDeploymentForRecord(
  targetRecord: DeploymentRecord,
  networkId: string
): string {
  if (targetRecord.deploymentStatus !== 'confirmed' || targetRecord.verifiedOnChain !== true) {
    throw new DeploymentNotVerifiedError(
      'the canonical deployment record is not confirmed'
    );
  }
  const verificationConfirmed =
    targetRecord.verification?.verifiedOnChain === true ||
    targetRecord.verification?.status === 'verified';
  if (
    !verificationConfirmed ||
    targetRecord.verification?.contractFoundOnChain !== true ||
    targetRecord.verification?.transactionFoundOnChain !== true ||
    targetRecord.verification?.contractDeployedByTransaction !== true
  ) {
    throw new DeploymentNotVerifiedError(
      'independent indexer verification of the contract, deploy transaction, and their relationship is missing'
    );
  }
  const normalizedAddress = normalizeHex64(targetRecord.contractAddress);
  if (!normalizedAddress) {
    throw new DeploymentNotVerifiedError('the recorded contract address is invalid');
  }
  if (!normalizeHex64(targetRecord.deployTxHash)) {
    throw new DeploymentNotVerifiedError('the recorded deploy transaction hash is invalid');
  }
  if (targetRecord.network !== networkId) {
    throw new DeploymentNotVerifiedError(
      `recorded network (${targetRecord.network}) does not match connected network (${networkId})`
    );
  }
  return normalizedAddress;
}

/**
 * Hard gate for all production protocol operations.
 * Returns the verified contract address only when the canonical record
 * carries an independently confirmed deployment on the expected network.
 * Throws otherwise. No circuit call may bypass this function.
 */
export function assertVerifiedDeployment(networkId: string): string {
  return assertVerifiedDeploymentForRecord(record, networkId);
}

/** Non-throwing check for UI state. */
export function isDeploymentVerified(networkId?: string): boolean {
  try {
    assertVerifiedDeployment(networkId || record.network);
    return true;
  } catch {
    return false;
  }
}

export function getDeploymentRecord(): Readonly<DeploymentRecord> {
  return record;
}
