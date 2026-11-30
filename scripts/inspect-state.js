import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { loadEnvFile } from './lib/wallet-seed.js';
import { normalizeHex } from './lib/deployment-verification.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
loadEnvFile(path.resolve(ROOT_DIR, '.env'));

export async function inspectContractState({
  recordPath = path.resolve(ROOT_DIR, 'src/contracts/deployed-contract.json'),
  graphqlUrl = process.env.MIDNIGHT_INDEXER_GRAPHQL || 'https://indexer.preview.midnight.network/api/v4/graphql',
  fetchImpl = fetch,
} = {}) {
  const record = JSON.parse(fs.readFileSync(recordPath, 'utf8'));
  const contractAddress = normalizeHex(record.contractAddress);
  if (!/^[0-9a-f]{64}$/.test(contractAddress)) {
    throw new Error('No confirmed 64-hex contractAddress found in deployed-contract.json.');
  }

  const res = await fetchImpl(graphqlUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      query:
        'query($a:HexEncoded!){ block { height protocolVersion } contractAction(address:$a){ address __typename state ... on ContractDeploy { transaction { hash block { height timestamp } } } ... on ContractCall { entryPoint transaction { hash block { height timestamp } } } } }',
      variables: { a: contractAddress },
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`GraphQL indexer returned HTTP ${res.status}`);
  const json = await res.json();
  if (Array.isArray(json.errors) && json.errors.length > 0) {
    throw new Error(json.errors.map((e) => e.message).join('; '));
  }
  const action = json?.data?.contractAction;
  return {
    network: record.network,
    contractAddress,
    chainHeight: json?.data?.block?.height ?? null,
    protocolVersion: json?.data?.block?.protocolVersion ?? null,
    latestActionType: action?.__typename ?? null,
    latestTxHash: action?.transaction?.hash ?? null,
    latestBlockHeight: action?.transaction?.block?.height ?? null,
    stateHexBytes: typeof action?.state === 'string' ? Math.floor(action.state.replace(/^0x/, '').length / 2) : 0,
  };
}

const invokedDirectly =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (invokedDirectly) {
  inspectContractState()
    .then((summary) => {
      console.log('======================================================================');
      console.log(`HORIZON ON-CHAIN STATE SUMMARY (${summary.network.toUpperCase()})`);
      console.log('======================================================================');
      console.log(`Contract Address : 0x${summary.contractAddress}`);
      console.log(`Chain Tip        : #${summary.chainHeight} (protocol=${summary.protocolVersion})`);
      console.log(`Latest Action    : ${summary.latestActionType} @ block #${summary.latestBlockHeight}`);
      console.log(`Latest Tx Hash   : ${summary.latestTxHash}`);
      console.log(`Ledger State Sz  : ${summary.stateHexBytes} bytes`);
    })
    .catch((err) => {
      console.error('❌ Inspect state failed:', err instanceof Error ? err.message : String(err));
      process.exit(1);
    });
}
