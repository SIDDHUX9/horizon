import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { printArtifactReport, verifyArtifacts } from './lib/artifact-integrity.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const recordPath = path.resolve(ROOT_DIR, 'src/contracts/deployed-contract.json');
const envPath = path.resolve(ROOT_DIR, '.env');
const showAddressInfo = process.argv.includes('--address-info');

function loadEnvIfPresent() {
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) continue;
    const idx = trimmed.indexOf('=');
    const key = trimmed.slice(0, idx).trim();
    const raw = trimmed.slice(idx + 1).trim();
    const unquoted = raw.replace(/^["']+|["']+$/g, '');
    if (!process.env[key]) {
      process.env[key] = unquoted;
    }
  }
}

loadEnvIfPresent();

const networkId = process.env.MIDNIGHT_NETWORK || 'preview';
const proofServerUrl = process.env.MIDNIGHT_PROOF_SERVER || 'http://127.0.0.1:6300';
const indexerUrl =
  process.env.MIDNIGHT_INDEXER || 'https://preview-service-v2-01.midnightexplorer.com/api/v1';

async function checkProofServer() {
  try {
    const response = await fetch(proofServerUrl, { signal: AbortSignal.timeout(5000) });
    return { reachable: true, status: response.status };
  } catch (error) {
    return { reachable: false, error: error instanceof Error ? error.message : String(error) };
  }
}

async function checkIndexer() {
  const response = await fetch(`${indexerUrl}/blocks/latest?limit=1`, {
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(`Indexer returned HTTP ${response.status}`);
  const json = await response.json();
  const block = json.data?.[0];
  if (!block) throw new Error('Indexer returned no blocks');
  return block;
}

async function inspectDerivedPreviewAddress() {
  const seedHex = (process.env.MIDNIGHT_WALLET_SEED || process.env.MIDNIGHT_COIN_KEY || '')
    .replace(/^0x/i, '')
    .trim();
  if (!/^[0-9a-fA-F]{64}$/.test(seedHex)) {
    console.log('ℹ️  No 64-hex MIDNIGHT_WALLET_SEED or MIDNIGHT_COIN_KEY found in environment.');
    return;
  }
  const sdk = await import('@midnightntwrk/wallet-sdk');
  const seed = Uint8Array.from(Buffer.from(seedHex, 'hex'));
  const hd = sdk.HDWallet.fromSeed(seed);
  if (hd.type !== 'seedOk') {
    console.log('ℹ️  Configured key did not yield a valid HDWallet seed.');
    return;
  }
  const derived = hd.hdWallet.selectAccount(0).selectRoles([sdk.Roles.NightExternal]).deriveKeysAt(0);
  if (derived.type !== 'keysDerived') {
    console.log('ℹ️  Unable to derive NightExternal key from configured seed.');
    return;
  }
  const ks = sdk.createKeystore({ kind: 'schnorr', secret: derived.keys[sdk.Roles.NightExternal] }, networkId);
  const address = ks.getBech32Address().toString();
  console.log(`🔑 Derived ${networkId} address: ${address}`);
  console.log('   Faucet: https://midnight-tmnight-preview.nethermind.dev/');
}

async function main() {
  console.log('====================================================================');
  console.log('HORIZON: MIDNIGHT DEPLOYMENT PREFLIGHT');
  console.log(`Network:      ${networkId}`);
  console.log(`Proof server: ${proofServerUrl}`);
  console.log(`Indexer:      ${indexerUrl}`);
  console.log('====================================================================\n');

  const artifacts = verifyArtifacts();
  printArtifactReport(artifacts);

  const server = await checkProofServer();
  if (!server.reachable) throw new Error(`Proof server unreachable: ${server.error}`);
  console.log(`✅ Proof server responded with HTTP ${server.status}.`);

  const block = await checkIndexer();
  console.log(`✅ Live indexer responded at block ${block.height ?? 'unknown'}.`);

  if (showAddressInfo) {
    await inspectDerivedPreviewAddress();
  }

  const record = JSON.parse(fs.readFileSync(recordPath, 'utf8'));
  if (record.verifiedOnChain || record.deploymentStatus === 'confirmed') {
    console.log('\nCanonical record already claims a verified deployment.');
    console.log('Run npm run verify:deployment before changing it.');
    return;
  }

  console.log('\n====================================================================');
  console.log('PREFLIGHT PASSED — NO DEPLOYMENT TRANSACTION WAS BUILT OR BROADCAST');
  console.log('====================================================================');
  console.log('To deploy with a funded Lace wallet, connect Lace in the UI and use');
  console.log('"Deploy Contract Now", then confirm with npm run confirm:deployment.');
}

main().catch((error) => {
  console.error('❌ Deployment preflight failed:', error instanceof Error ? error.message : String(error));
  process.exit(1);
});
