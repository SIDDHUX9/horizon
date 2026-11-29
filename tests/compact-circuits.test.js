import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as compactRuntime from '@midnight-ntwrk/compact-runtime';
import { Contract, ledger } from '../src/contracts/compiled/contract/index.js';

const COIN_PK = '00'.repeat(32);
const CONTRACT_ADDR = '02'.padEnd(64, '0');

function filledBytes(fill) {
  return new Uint8Array(32).fill(fill);
}

function makeContract() {
  return new Contract({
    getBorrowerSnapshot: (ctx) => {
      if (!ctx.privateState?.snapshot) {
        throw new Error('Missing private snapshot');
      }
      return [ctx.privateState, ctx.privateState.snapshot];
    },
  });
}

async function initContract(contract, snapshot = null) {
  const ctorCtx = compactRuntime.createConstructorContext({ snapshot }, COIN_PK);
  return contract.initialState(ctorCtx);
}

function nextContext(contractState, privateState, circuitId) {
  return compactRuntime.createCircuitContext({
    circuitId,
    contractAddress: CONTRACT_ADDR,
    coinPublicKeyOrZswapState: COIN_PK,
    contractState,
    privateState,
  });
}

function computeExpectedCompactCommitment(snapshot) {
  const bytes32Type = new compactRuntime.CompactTypeBytes(32);
  const uint64Type = new compactRuntime.CompactTypeUnsignedInteger(18446744073709551615n, 8);
  const uint32Type = new compactRuntime.CompactTypeUnsignedInteger(4294967295n, 4);
  const descriptor = {
    alignment: () =>
      uint64Type
        .alignment()
        .concat(
          uint64Type
            .alignment()
            .concat(
              uint32Type
                .alignment()
                .concat(uint32Type.alignment().concat(bytes32Type.alignment()))
            )
        ),
    fromValue: (v) => ({
      actual_income: uint64Type.fromValue(v),
      existing_debt: uint64Type.fromValue(v),
      computed_dti_ratio: uint32Type.fromValue(v),
      computed_collateral_ratio: uint32Type.fromValue(v),
      salt: bytes32Type.fromValue(v),
    }),
    toValue: (v) =>
      uint64Type
        .toValue(v.actual_income)
        .concat(
          uint64Type
            .toValue(v.existing_debt)
            .concat(
              uint32Type
                .toValue(v.computed_dti_ratio)
                .concat(
                  uint32Type
                    .toValue(v.computed_collateral_ratio)
                    .concat(bytes32Type.toValue(v.salt))
                )
            )
        ),
  };
  return compactRuntime.persistentHash(descriptor, snapshot);
}

test('compiled Compact circuits execute full lending and repayment lifecycle', async () => {
  const contract = makeContract();
  const snapshot = {
    actual_income: 95000n,
    existing_debt: 19000n,
    computed_dti_ratio: 2000n, // 20%
    computed_collateral_ratio: 15000n, // 150%
    salt: filledBytes(0x77),
  };

  const init = await initContract(contract, { snapshot });
  const poolId = filledBytes(0x11);
  const lender = filledBytes(0x22);
  const borrower = filledBytes(0x33);
  const loanId = filledBytes(0x44);

  // 1. Create Lending Pool
  const createRes = await contract.impureCircuits.createLendingPool(
    nextContext(init.currentContractState.data, { snapshot }, 'createLendingPool'),
    poolId,
    lender,
    100000n,
    50000n,
    4000n,
    15000n,
    600n, // 6%
    2592000n
  );

  // 2. Submit Financial Snapshot and confirm Compact persistentHash matches bit-for-bit
  const snapRes = await contract.impureCircuits.submitFinancialSnapshot(
    nextContext(createRes.context.callContext.currentQueryContext.state, { snapshot }, 'submitFinancialSnapshot'),
    borrower
  );
  const expectedDigest = computeExpectedCompactCommitment(snapshot);
  assert.deepEqual(snapRes.result, expectedDigest);

  // 3. Request Loan
  const loanRes = await contract.impureCircuits.requestLoan(
    nextContext(snapRes.context.callContext.currentQueryContext.state, { snapshot }, 'requestLoan'),
    loanId,
    poolId,
    borrower,
    40000n,
    60000n,
    1000n
  );
  const afterLoan = ledger(loanRes.context.callContext.currentQueryContext.state);
  assert.equal(afterLoan.pools.lookup(poolId).pool_liquidity, 60000n);
  assert.equal(afterLoan.pools.lookup(poolId).total_lent, 40000n);
  assert.equal(afterLoan.loans.lookup(loanId).status, 1); // ACTIVE
  assert.equal(afterLoan.loans.lookup(loanId).collateral_locked, 60000n);

  // 4. Partial Repayment keeps loan ACTIVE
  const partialRes = await contract.impureCircuits.repayLoan(
    nextContext(loanRes.context.callContext.currentQueryContext.state, { snapshot }, 'repayLoan'),
    filledBytes(0x55),
    loanId,
    borrower,
    20000n,
    2000n
  );
  const afterPartial = ledger(partialRes.context.callContext.currentQueryContext.state);
  assert.equal(afterPartial.loans.lookup(loanId).status, 1); // ACTIVE
  assert.equal(afterPartial.loans.lookup(loanId).total_repaid, 20000n);

  // 5. Final Repayment (principal 40000 + 6% interest = 42400 total; remaining = 22400)
  const finalRes = await contract.impureCircuits.repayLoan(
    nextContext(partialRes.context.callContext.currentQueryContext.state, { snapshot }, 'repayLoan'),
    filledBytes(0x56),
    loanId,
    borrower,
    22400n,
    3000n
  );
  const afterFinal = ledger(finalRes.context.callContext.currentQueryContext.state);
  assert.equal(afterFinal.loans.lookup(loanId).status, 2); // REPAID
  assert.equal(afterFinal.loans.lookup(loanId).collateral_locked, 0n);
  assert.equal(afterFinal.repayments.size(), 2n);
});

test('compiled Compact circuits reject failing inequalities and premature liquidation', async () => {
  const contract = makeContract();
  const validSnapshot = {
    actual_income: 85000n,
    existing_debt: 15000n,
    computed_dti_ratio: 1765n,
    computed_collateral_ratio: 15000n,
    salt: filledBytes(0x88),
  };

  const init = await initContract(contract, { snapshot: validSnapshot });
  const poolId = filledBytes(0x01);
  const lender = filledBytes(0x02);
  const borrower = filledBytes(0x03);

  // Reject pool with collateral ratio < 100%
  await assert.rejects(
    () =>
      contract.impureCircuits.createLendingPool(
        nextContext(init.currentContractState.data, { snapshot: validSnapshot }, 'createLendingPool'),
        poolId,
        lender,
        100000n,
        50000n,
        4000n,
        9000n,
        500n,
        86400n
      ),
    /Minimum collateral ratio must be at least 100%/
  );

  const poolRes = await contract.impureCircuits.createLendingPool(
    nextContext(init.currentContractState.data, { snapshot: validSnapshot }, 'createLendingPool'),
    poolId,
    lender,
    100000n,
    50000n,
    4000n,
    15000n,
    500n,
    86400n
  );

  // Submit low-income snapshot and verify requestLoan fails income floor assertion
  const lowIncomeSnapshot = { ...validSnapshot, actual_income: 20000n };
  const lowSnapRes = await contract.impureCircuits.submitFinancialSnapshot(
    nextContext(
      poolRes.context.callContext.currentQueryContext.state,
      { snapshot: lowIncomeSnapshot },
      'submitFinancialSnapshot'
    ),
    borrower
  );
  await assert.rejects(
    () =>
      contract.impureCircuits.requestLoan(
        nextContext(
          lowSnapRes.context.callContext.currentQueryContext.state,
          { snapshot: lowIncomeSnapshot },
          'requestLoan'
        ),
        filledBytes(0x10),
        poolId,
        borrower,
        10000n,
        15000n,
        1000n
      ),
    /Income below lender threshold/
  );

  // Submit valid snapshot, verify tampered witness commitment fails
  const validSnapRes = await contract.impureCircuits.submitFinancialSnapshot(
    nextContext(
      poolRes.context.callContext.currentQueryContext.state,
      { snapshot: validSnapshot },
      'submitFinancialSnapshot'
    ),
    borrower
  );
  await assert.rejects(
    () =>
      contract.impureCircuits.requestLoan(
        nextContext(
          validSnapRes.context.callContext.currentQueryContext.state,
          { snapshot: { ...validSnapshot, actual_income: 999999n } },
          'requestLoan'
        ),
        filledBytes(0x11),
        poolId,
        borrower,
        10000n,
        15000n,
        1000n
      ),
    /Private witness does not match registered snapshot commitment/
  );

  // Create valid loan, reject early liquidation, succeed overdue liquidation
  const activeLoanRes = await contract.impureCircuits.requestLoan(
    nextContext(
      validSnapRes.context.callContext.currentQueryContext.state,
      { snapshot: validSnapshot },
      'requestLoan'
    ),
    filledBytes(0x12),
    poolId,
    borrower,
    20000n,
    30000n,
    1000n
  );

  await assert.rejects(
    () =>
      contract.impureCircuits.liquidate(
        nextContext(
          activeLoanRes.context.callContext.currentQueryContext.state,
          { snapshot: validSnapshot },
          'liquidate'
        ),
        filledBytes(0x12),
        filledBytes(0x99),
        1000n + 86400n // exact due date, not strictly past
      ),
    /Loan has not passed due date/
  );

  const liqRes = await contract.impureCircuits.liquidate(
    nextContext(
      activeLoanRes.context.callContext.currentQueryContext.state,
      { snapshot: validSnapshot },
      'liquidate'
    ),
    filledBytes(0x12),
    filledBytes(0x99),
    1000n + 86401n
  );
  const afterLiq = ledger(liqRes.context.callContext.currentQueryContext.state);
  assert.equal(afterLiq.loans.lookup(filledBytes(0x12)).status, 4); // LIQUIDATED
  assert.equal(afterLiq.loans.lookup(filledBytes(0x12)).collateral_locked, 0n);
  assert.equal(afterLiq.pools.lookup(poolId).pool_liquidity, 110000n); // 80k + 30k seized
});
