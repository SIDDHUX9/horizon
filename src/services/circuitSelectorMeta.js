/**
 * Canonical metadata for Horizon's 5 exported Compact circuits matching
 * `src/contracts/horizon.compact` and `src/contracts/compiled/compiler/contract-info.json`.
 */
export const HORIZON_CIRCUIT_META = {
  submitFinancialSnapshot: {
    name: 'submitFinancialSnapshot',
    role: 'Borrower Privacy',
    summary: 'Commits private income, debt, and blinding salt via persistentHash.',
    ledgerTargets: ['credit_commitments'],
  },
  createLendingPool: {
    name: 'createLendingPool',
    role: 'Lender Liquidity',
    summary: 'Registers pool liquidity, underwriting floors, APR, and term duration.',
    ledgerTargets: ['pools', 'pool_counter'],
  },
  requestLoan: {
    name: 'requestLoan',
    role: 'ZK Underwriting',
    summary: 'Proves snapshot commitment, income floor, DTI ceiling, and CR without revealing income.',
    ledgerTargets: ['loans', 'pools', 'loan_counter'],
  },
  repayLoan: {
    name: 'repayLoan',
    role: 'Loan Settlement',
    summary: 'Records installment repayment and releases escrowed collateral on full payoff.',
    ledgerTargets: ['loans', 'pools', 'repayments', 'repayment_counter'],
  },
  liquidate: {
    name: 'liquidate',
    role: 'Default Resolution',
    summary: 'Verifies current_timestamp > due_date for expired ACTIVE loans and settles escrow.',
    ledgerTargets: ['loans'],
  },
};

export function listHorizonCircuits() {
  return Object.keys(HORIZON_CIRCUIT_META);
}

export function getHorizonCircuitMeta(circuitName) {
  return HORIZON_CIRCUIT_META[circuitName] || null;
}
