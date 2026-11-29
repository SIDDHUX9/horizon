import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { verifyArtifacts } from './lib/artifact-integrity.js';
import { loadEnvFile } from './lib/wallet-seed.js';
import { normalizeHex, sameHex } from './lib/deployment-verification.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
loadEnvFile(path.resolve(ROOT_DIR, '.env'));

export async function runLiveContractCheck({
  recordPath = path.resolve(ROOT_DIR, 'src/contracts/deployed-contract.json'),
  rpcUrl = process.env.MIDNIGHT_RPC_URL || 'https://rpc.preview.midnight.network',
  graphqlUrl = process.env.MIDNIGHT_INDEXER_GRAPHQL || 'https://indexer.preview.midnight.network/api/v4/graphql',
  proofServerUrl = process.env.MIDNIGHT_PROOF_SERVER || 'http://127.0.0.1:6300',
  fetchImpl = fetch,
} = {}) {
  const artifacts = verifyArtifacts();
  const record = JSON.parse(fs.readFileSync(recordPath, 'utf8'));
  const contractAddress = normalizeHex(record.contractAddress);
  const deployTxHash = normalizeHex(record.deployTxHash);

  const [rpcRes, gqlRes, proofRes] = await Promise.all([
    fetchImpl(rpcUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'state_getRuntimeVersion', params: [] }),
      signal: AbortSignal.timeout(8000),
    }),
    fetchImpl(graphqlUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        query:
          'query($a:HexEncoded!){ block { height protocolVersion } contractAction(address:$a){ address __typename ... on ContractDeploy { transaction { hash block { height hash } } } } }',
        variables: { a: contractAddress },
      }),
      signal: AbortSignal.timeout(8000),
    }),
    fetchImpl(`${proofServerUrl.replace(/\/$/, '')}/health`, {
      signal: AbortSignal.timeout(4000),
    }).catch(() => null),
  ]);

  if (!rpcRes.ok) throw new Error(`RPC returned HTTP ${rpcRes.status}`);
  if (!gqlRes.ok) throw new Error(`GraphQL indexer returned HTTP ${gqlRes.status}`);

  const rpcJson = await rpcRes.json();
  const gqlJson = await gqlRes.json();
  const action = gqlJson?.data?.contractAction;
  const blockTip = gqlJson?.data?.block;

  const contractMatches = sameHex(action?.address, contractAddress);
  const deployTxMatches = sameHex(action?.transaction?.hash, deployTxHash);

  return {
    manifestHash: artifacts.manifestHash,
    runtimeSpecVersion: rpcJson?.result?.specVersion ?? null,
    indexerHeight: blockTip?.height ?? null,
    protocolVersion: blockTip?.protocolVersion ?? null,
    contractAddress,
    deployTxHash,
    deployBlockHeight: action?.transaction?.block?.height ?? null,
    contractVerifiedOnChain: contractMatches && deployTxMatches,
    proofServerOnline: Boolean(proofRes?.ok),
  };
}

const invokedDirectly =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (invokedDirectly) {
  runLiveContractCheck()
    .then((report) => {
      console.log('======================================================================');
      console.log('HORIZON LIVE CONTRACT & INFRASTRUCTURE CHECK');
      console.log('======================================================================');
      console.log(`Manifest SHA-256 : ${report.manifestHash}`);
      console.log(`Preview RPC Spec : ${report.runtimeSpecVersion}`);
      console.log(`Indexer Tip      : #${report.indexerHeight} (protocol=${report.protocolVersion})`);
      console.log(`Contract Addr    : 0x${report.contractAddress}`);
      console.log(`Deploy Block     : #${report.deployBlockHeight}`);
      console.log(`On-Chain Match   : ${report.contractVerifiedOnChain ? 'VERIFIED' : 'MISMATCH'}`);
      console.log(`Proof Server     : ${report.proofServerOnline ? 'ONLINE' : 'OFFLINE (optional for reads)'}`);
      if (!report.contractVerifiedOnChain) {
        process.exitCode = 1;
      }
    })
    .catch((err) => {
      console.error('❌ Live contract check failed:', err instanceof Error ? err.message : String(err));
      process.exit(1);
    });
}
