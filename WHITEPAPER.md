# HORIZON PROTOCOL
## Zero-Knowledge Private Underwriting & Dual-Ledger Credit Infrastructure on Midnight Network

*Version 2.0 — Verified Midnight Preview Release*  
*Repository: [SIDDHUX9/horizon](https://github.com/SIDDHUX9/horizon)*  
*Network Target: Midnight Preview (Ledger v9)*  
*Contract Address: `0x1216e9fb54abc8315ffa398dcf14146b4b4badbd52154c49c7b4e95d3a0cac7c`*  
*Deployment Tx: `0xdc011de14a3f6d830411850264a1bf7c0939387f1f2b03a2845592559100b908` (Block `#327615`)*

---

## Status notice

Horizon is compiled with `compactc 0.36.1` (Compact language `0.28.0`, runtime `0.21.0`) and **deployed and independently verified on Midnight Preview** (`src/contracts/deployed-contract.json`). Independent verification via Midnight Preview Explorer REST and Indexer GraphQL v4 (`npm run verify:deployment` and `npm run check:live`) confirms contract existence, deployment transaction finality at block `#327615`, and exact contract-transaction linkage.

The web application boots into an interactive **Midnight Preview** workspace out of the box and supports one-click upgrade to **full client-side ZK proving** through the Lace Preview wallet and a local Docker Proof Server (`http://127.0.0.1:6300`).

> **Research & Audit Note:** Horizon is a live testnet protocol. Before mainnet deployment with real economic value, Compact v2 scope items—native token custody (`coin`/`send`), ledger-native block timestamp verification, and decentralized income issuer attestation registries—must be completed and externally audited.

---

## Abstract

Decentralized finance credit markets remain constrained by an architectural dilemma: without verifiable borrower underwriting, public lending protocols enforce high overcollateralization ($125\%$–$200\%+$), restricting on-chain credit to leveraged speculation. Conversely, introducing traditional underwriting onto transparent ledgers forces full borrower disclosure, exposing personal cash flows to front-running, MEV predation, and privacy breaches.

Horizon resolves this tradeoff using Midnight's dual-ledger architecture. Borrowers store private income, debt, DTI, collateral ratio targets, and 32-byte blinding entropy inside a client-local witness store (`abstract-level` LevelDB encrypted in-browser) and evaluate zero-knowledge constraints locally via a Proof Server. Only succinct ZK validity proofs, non-invertible `persistentHash<FinancialSnapshot>` commitments, and public lending pool state transitions settle onto the Midnight Preview ledger.

---

## 1. Problem and design goals

### 1.1 Limitations of transparent overcollateralization

Conventional DeFi money markets evaluate solvency strictly from deposited collateral:

$$
C_{\text{deposited}} \ge \mu \cdot L_{\text{borrowed}}, \quad \mu \in [1.25, 2.00]
$$

This approach locks borrowers out of productive working-capital credit, exposes individual liquidation thresholds to adversarial searchers, and prevents portable, privacy-preserving repayment reputation.

### 1.2 Privacy-preserving credit architecture

Off-chain KYC custodians centralize breach risk and censor access. Horizon establishes six design goals:

1. **Zero-Knowledge Threshold Satisfaction:** Borrowers prove eligibility inequalities against pool rules without disclosing raw financial inputs.
2. **Transparent Pool Policies:** Lenders publish auditable minimum income floors, maximum DTI ratios, minimum collateral ratios, fixed APRs, and term durations on-chain.
3. **Deterministic Non-Divisive Arithmetic:** All circuit ratios are verified through linear `Uint<128>` cross-multiplication.
4. **Commitment-Bound Witnesses:** Requested loans re-derive `persistentHash<FinancialSnapshot>` inside the `requestLoan` circuit and assert equality against prior on-chain commitments.
5. **Local Encrypted Private State & Portable Recovery:** Witness data resides locally on the user's device and exports via PBKDF2-SHA256 + AES-256-GCM encrypted backup envelopes.
6. **Independently Verifiable Deployment & Artifacts:** Compiler outputs, ZKIR hashes, contract addresses, and indexer confirmations are continuously checked in CI and CLI verification tools.

---

## 2. Dual-Ledger Architecture

### 2.1 System topology

```
Browser / Node Client (@midnight-ntwrk/midnight-js-* runtime v0.21.0)
  ├── Lace Preview DApp Connector v4 (shielded / unshielded / dust balancing)
  ├── PrivateStateProvider (browser-local password-encrypted LevelDB witness store)
  ├── Artifact Server & Manifest Pinning (contract-manifest.json integrity check)
  └── Local Docker Proof Server (http://127.0.0.1:6300 • midnightntwrk/proof-server:9.0.2)

Midnight Preview Network (Ledger v9)
  ├── Compact Smart Contract Ledger Maps (pools, loans, repayments, credit_commitments)
  ├── ZK SNARK Proof & State Transition Consensus Verification
  └── Public Indexer v4 GraphQL & Explorer REST (https://preview.midnightexplorer.com)
```

### 2.2 Public vs. private state separation

| Attribute | Domain | Cryptographic Form | Implementation |
| :--- | :--- | :--- | :--- |
| Borrower Gross Income ($I$) | Private Witness | `Uint<64>` | Local password-encrypted `PrivateState` |
| Existing Debt ($D$) | Private Witness | `Uint<64>` | Local password-encrypted `PrivateState` |
| Debt-to-Income Ratio ($\text{DTI}$) | Private Witness | `Uint<32>` (bps) | Verified via cross-multiplication in ZKIR |
| Collateral Ratio ($\text{CR}$) | Private Witness | `Uint<32>` (bps) | Verified against pool minimum & locked collateral |
| Blinding Salt ($\rho$) | Private Witness | `Bytes<32>` | CSPRNG generated (`generateBlindingSaltHex`) |
| Snapshot Commitment ($C_{\mathcal{S}}$) | Public Ledger | `Bytes<32>` (`persistentHash`) | Stored in `credit_commitments` map |
| Pool Rules & Liquidity | Public Ledger | `struct LendingPool` | Stored in `pools` ledger map |
| Loan Accounting & Collateral | Public Ledger | `struct Loan` | Integer ledger accounting in `loans` map |
| Repayment Events | Public Ledger | `struct RepaymentEvent` | Immutable audit entries in `repayments` map |

### 2.3 Progressive Proving Modes

1. **Interactive Preview Workspace (Default):** Allows immediate protocol walkthroughs across borrower underwriting, lender pool creation, loan repayment, liquidation inspection, and real-time explorer state queries without blocking on external wallet extensions.
2. **Full Hardware / Docker ZK Proving Mode:** Activated from the header (`Unlock full potential by setting up Docker Proof Server`) when `http://127.0.0.1:6300` is reachable and a Lace Preview wallet + 16+ character mixed-class private-state passphrase are unlocked. Circuit invocations generate genuine SNARK proofs in ZKIR and submit balanced transactions on Midnight Preview.

---

## 3. Mathematical Formulations & Cross-Multiplication

### 3.1 Snapshot commitment binding

A borrower's financial snapshot tuple is represented privately as:

$$
\mathcal{S} = \langle I, D, \text{DTI}, \text{CR}, \rho \rangle
$$

where $I, D \in \mathbb{N}_{64}$, $\text{DTI}, \text{CR} \in [0, 2^{32}-1]$ in basis points ($1\% = 100\text{ bps}$), and $\rho \in \{0,1\}^{256}$. On submission (`submitFinancialSnapshot`), the circuit evaluates:

$$
C_{\mathcal{S}} = \operatorname{persistentHash}(\mathcal{S})
$$

and binds $C_{\mathcal{S}}$ in the `credit_commitments` public ledger map. When `requestLoan` executes later, the circuit recomputes $\operatorname{persistentHash}(\mathcal{S})$ from the local private witness and asserts equality against the previously committed digest.

### 3.2 Linearized circuit inequalities (`Uint<128>`)

Division inside SNARK arithmetic circuits adds constraint overhead and remainder-range proofs. Horizon casts all underwriting inequalities into exact integer cross-multiplication over 128-bit unsigned integers:

1. **Minimum Income Eligibility:**

$$
I \ge I_{\min}
$$

2. **Debt-to-Income Consistency & Pool Ceiling:**

$$
\text{DTI} \le \text{DTI}_{\max}, \qquad D \cdot 10000 \le I \cdot \text{DTI}
$$

3. **Collateral Adequacy & Solvency Ratio:**

$$
\text{CR} \ge \text{CR}_{\min}, \qquad C_{\text{dep}} \cdot 10000 \ge L_{\text{req}} \cdot \text{CR}
$$

4. **Principal + Interest Settlement Threshold:**

$$
\sum R_k \cdot 10000 \ge L \cdot (10000 + r_{\text{bps}})
$$

Because $10000$ scales integer amounts to basis-point resolution, every inequality is verified down to single-unit precision inside the compiled ZKIR circuits.

---

## 4. Compact Smart Contract Circuits

Horizon exports five circuits in `src/contracts/horizon.compact` (compiled with `compactc 0.36.1`):

1. **`createLendingPool`** — Registers public pool liquidity (`deposit_amount`), income floor (`min_income`), maximum DTI (`max_debt_to_income_bps \le 10000`), minimum collateral ratio (`min_collateral_ratio_bps \ge 10000`), fixed interest rate (`interest_rate_bps`), and duration (`term_duration > 0`).
2. **`submitFinancialSnapshot`** — Reads private witness fields (`income`, `debt`, `dti_bps`, `collateral_ratio_bps`, `salt`), computes `persistentHash<FinancialSnapshot>`, and stores the commitment for the borrower identifier.
3. **`requestLoan`** — Proves commitment preimage consistency, checks pool eligibility inequalities (`income`, `DTI`, `CR`), checks collateral cross-multiplication against `loan_amount`, decrements available pool liquidity, and initializes an `ACTIVE` `Loan` record.
4. **`repayLoan`** — Appends a `RepaymentEvent`, accumulates `total_repaid`, checks the cross-multiplied full settlement threshold `repaid * 10000 >= loan_amount * (10000 + rate_bps)`, and unlocks collateral accounting / transitions status to `REPAID` upon payoff.
5. **`liquidate`** — Enforces default resolution strictly when an `ACTIVE` loan satisfies `current_time > due_date`, marking the position `LIQUIDATED`.

---

## 5. Compilation, Verification & Proof Infrastructure

### 5.1 Deterministic artifact verification

```bash
npm run compile:compact      # Safe source & manifest integrity verification (compactc 0.36.1)
npm run preflight:proof      # Verifies prover/verifier keys, ZKIR, and :6300 reachability
npm run verify:deployment    # Validates deployed-contract.json against Midnight Preview Indexer
npm run check:live           # Queries live on-chain contract actions & endpoints
```

Each circuit ships with committed artifacts under `src/contracts/compiled/`:

* `contract/index.js` & `contract/index.d.ts` (typed Compact bindings)
* `zkir/<circuit>.zkir` & `zkir/<circuit>.bzkir`
* `keys/<circuit>.prover` & `keys/<circuit>.verifier`
* `compiler/contract-manifest.json` (SHA-256 manifest pinned directly in client & CI checks)

### 5.2 Docker Proof Server & Private State Security

Running the Midnight proof server locally keeps all witness preimages inside user-controlled memory:

```bash
docker pull midnightntwrk/proof-server:9.0.2
docker run -d --name midnight-proof-server -p 6300:6300 midnightntwrk/proof-server:9.0.2
curl http://127.0.0.1:6300/health
```

Browser private-state storage enforces Midnight.js passphrase policy (minimum 16 characters, 3+ character classes, non-sequential) via `evaluatePrivateStatePassword`, and encrypted recovery bundles use PBKDF2-SHA256 + AES-256-GCM audited by `auditPayloadForCleartextSecrets`.

---

## 6. Security Analysis & Scope Boundaries

### 6.1 Cryptographically & programmatically verified today

* **Deployed & Verified Preview Contract:** On-chain deployment `0x1216e9fb54abc8315ffa398dcf14146b4b4badbd52154c49c7b4e95d3a0cac7c` confirmed at block `#327615`.
* **In-Circuit Underwriting Assertions:** Every `Uint<128>` inequality is compiled into `.zkir`/`.prover`/`.verifier` artifacts and verified programmatically against the Compact runtime in automated tests.
* **Client Secret Hygiene:** Network wire auditing (`networkAudit`) and export auditing reject clear-text leakage of salts, passphrases, or secret witness fields.
* **Comprehensive Test Suite:** Node test runner (`tests/*.test.js`), `tsc --noEmit`, Vite bundle build, manifest pinning, and deployment verification gates run cleanly via `npm run ci`.

### 6.2 Compact v1 boundaries & v2 upgrade path

* **Token Custody:** Currently models pool liquidity, collateral locked, and repayments as ledger integers rather than shielded Midnight native `coin`/`receive`/`send` UTXO transfers.
* **Time Oracle:** `liquidate` evaluates caller-supplied timestamps; binding directly to Midnight consensus block time closes timestamp spoofing vectors.
* **Issuer Attestations:** While ECDSA P-256 payroll/open-banking attestation signing is implemented in `CreditProfileView`, on-chain verification of issuer public keys inside Compact circuits is planned for v2.
* **Snapshot Key Ownership:** `submitFinancialSnapshot` associates commitments with caller-provided identifiers; v2 adds in-circuit public-key ownership proofs.

---

## 7. Roadmap & Conclusion

Horizon proves that privacy-preserving credit underwriting and transparent liquidity accounting coexist cleanly on Midnight Network.

1. **Completed (v1.0 -> v2.0 Preview):**
   * Formalized and compiled five Compact v0.36.1 circuits with cross-multiplied integer arithmetic.
   * Deployed and independently verified the contract on Midnight Preview (`block #327615`).
   * Integrated browser-local encrypted LevelDB private state, Docker Proof Server (`:6300`) onboarding, headless deployer scripts, real-time explorer state decoding, and an automated CI verification suite.
2. **Next Milestone (v2.0 Ledger Native):**
   * Shielded NIGHT/DUST native token escrow custody (`coin` / `send`).
   * In-circuit issuer signature verification for zkTLS/bank income attestations.
   * Ledger block-timestamp binding and incremental private credit-score accumulators.
   * External cryptographic security audit prior to Mainnet launch.

---

*© 2026 Horizon Protocol contributors. Built for the Midnight Network ecosystem.*
