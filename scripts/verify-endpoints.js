import path from 'path';
import { fileURLToPath } from 'url';
import { loadEnvFile } from './lib/wallet-seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
loadEnvFile(path.resolve(ROOT_DIR, '.env'));

export async function probeMidnightEndpoints({
  rpcUrl = process.env.MIDNIGHT_RPC_URL || 'https://rpc.preview.midnight.network',
  graphqlUrl = process.env.MIDNIGHT_INDEXER_GRAPHQL || 'https://indexer.preview.midnight.network/api/v4/graphql',
  restUrl = 'https://preview-service-v2-01.midnightexplorer.com/api/v1/blocks/latest?limit=1',
  proofServerUrl = process.env.MIDNIGHT_PROOF_SERVER || 'http://127.0.0.1:6300',
  fetchImpl = fetch,
} = {}) {
  const probe = async (name, url, init) => {
    const start = Date.now();
    try {
      const res = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(6000) });
      return { name, ok: res.ok, status: res.status, latencyMs: Date.now() - start };
    } catch (err) {
      return {
        name,
        ok: false,
        status: 0,
        latencyMs: Date.now() - start,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  };

  return Promise.all([
    probe('Preview RPC', rpcUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'system_version', params: [] }),
    }),
    probe('GraphQL v4 Indexer', graphqlUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query: '{ block { height } }' }),
    }),
    probe('REST Explorer', restUrl, { method: 'GET' }),
    probe('Proof Server (:6300)', `${proofServerUrl.replace(/\/$/, '')}/health`, { method: 'GET' }),
  ]);
}

const invokedDirectly =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (invokedDirectly) {
  probeMidnightEndpoints()
    .then((results) => {
      for (const r of results) {
        const badge = r.ok ? 'ONLINE' : 'OFFLINE';
        console.log(`${r.name.padEnd(22)} ${badge.padEnd(8)} HTTP=${r.status} (${r.latencyMs}ms)`);
      }
    })
    .catch((err) => {
      console.error('❌ Endpoint probe error:', err instanceof Error ? err.message : String(err));
      process.exit(1);
    });
}
