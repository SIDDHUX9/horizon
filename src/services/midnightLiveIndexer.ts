export interface MidnightBlock {
  height: number;
  hash: string;
  parentHash: string;
  author: string;
  timestamp: number;
  protocolVersion: number;
  txCount: number;
}

export interface MidnightTx {
  hash: string;
  type: string;
  status: string;
  entryPoint: string | null;
  actionType: string;
  blockHeight: number;
  timestamp: number;
  paidFees: string;
}

export interface NetworkStats {
  blockHeight: number;
  totalTransactions?: number;
  network: string;
}

import { getNetworkPreset } from './networkPresets';

/**
 * Public indexer endpoint. Override for preprod/mainnet with VITE_INDEXER_URL;
 * wallet-provided endpoints remain authoritative for contract calls.
 */
const DEFAULT_PRESET = getNetworkPreset(import.meta.env.VITE_MIDNIGHT_NETWORK || 'preview');
const INDEXER_BASE = (
  import.meta.env.VITE_INDEXER_URL ||
  DEFAULT_PRESET.indexerRestUrl ||
  'https://preview-service-v2-01.midnightexplorer.com/api/v1'
).replace(/\/$/, '');
const DEFAULT_GRAPHQL_URL = DEFAULT_PRESET.indexerGraphqlUrl;

export interface IndexerHealth {
  online: boolean;
  blockHeight: number | null;
  latencyMs: number;
  endpoint: string;
}

export interface ContractDeployDetails {
  address: string;
  actionType: string;
  deployTxHash: string | null;
  blockHeight: number | null;
  blockHash: string | null;
  timestamp: number | null;
}

export class MidnightLiveIndexer {
  static getEndpoint(): string {
    return INDEXER_BASE;
  }

  static async checkHealth(): Promise<IndexerHealth> {
    const started = Date.now();
    try {
      const res = await fetch(`${INDEXER_BASE}/blocks/latest?limit=1`, {
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const latest = json.data?.[0];
      return {
        online: true,
        blockHeight: typeof latest?.height === 'number' ? latest.height : null,
        latencyMs: Date.now() - started,
        endpoint: INDEXER_BASE,
      };
    } catch {
      return {
        online: false,
        blockHeight: null,
        latencyMs: Date.now() - started,
        endpoint: INDEXER_BASE,
      };
    }
  }

  static async getLatestBlocks(limit = 5): Promise<MidnightBlock[]> {
    try {
      const res = await fetch(`${INDEXER_BASE}/blocks/latest?limit=${limit}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      return json.data || [];
    } catch (err) {
      console.warn('Live indexer fetch error (blocks):', err);
      return [];
    }
  }

  static async getLatestTransactions(limit = 10): Promise<MidnightTx[]> {
    try {
      const res = await fetch(`${INDEXER_BASE}/transactions/latest?limit=${limit}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      return json.data || [];
    } catch (err) {
      console.warn('Live indexer fetch error (txs):', err);
      return [];
    }
  }

  static async getContractTransactions(
    contractAddress: string,
    limit = 20
  ): Promise<MidnightTx[]> {
    const clean = contractAddress.replace(/^0x/i, '').toLowerCase();
    if (!clean) return [];
    try {
      const search = await this.searchOnChain(clean);
      const matches = Array.isArray(search?.matches) ? search.matches : [];
      const txs: MidnightTx[] = matches
        .filter((m: any) => m?.entityType === 'transaction' || m?.hash)
        .slice(0, limit)
        .map((m: any) => ({
          hash: m.hash || m.id || '',
          type: m.type || 'contract_call',
          status: m.status || 'confirmed',
          entryPoint: m.entryPoint || null,
          actionType: m.actionType || 'ContractCall',
          blockHeight: Number(m.blockHeight || 0),
          timestamp: Number(m.timestamp || Date.now()),
          paidFees: String(m.paidFees || '0'),
        }))
        .filter((tx: MidnightTx) => Boolean(tx.hash));
      if (txs.length > 0) return txs;
      return [];
    } catch (err) {
      console.warn('Contract transaction query failed:', err);
      return [];
    }
  }

  static async getContractDeployDetails(
    contractAddress: string,
    graphqlUrl = DEFAULT_GRAPHQL_URL,
    fetchImpl: typeof fetch = fetch
  ): Promise<ContractDeployDetails | null> {
    const clean = contractAddress.replace(/^0x/i, '').toLowerCase();
    if (!/^[0-9a-f]{64}$/.test(clean)) return null;
    try {
      const res = await fetchImpl(graphqlUrl, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          query:
            'query($a:HexEncoded!){ contractAction(address:$a){ address __typename ... on ContractDeploy { transaction { hash block { height hash timestamp } } } } }',
          variables: { a: clean },
        }),
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) return null;
      const json = await res.json();
      const action = json?.data?.contractAction;
      if (!action?.address) return null;
      return {
        address: action.address,
        actionType: action.__typename || 'ContractDeploy',
        deployTxHash: action.transaction?.hash ?? null,
        blockHeight: action.transaction?.block?.height ?? null,
        blockHash: action.transaction?.block?.hash ?? null,
        timestamp: action.transaction?.block?.timestamp ?? null,
      };
    } catch {
      return null;
    }
  }

  static async searchOnChain(query: string): Promise<any> {
    try {
      const res = await fetch(`${INDEXER_BASE}/search/graphql?q=${encodeURIComponent(query)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      return json.data || null;
    } catch (err) {
      console.warn('Live indexer search error:', err);
      return null;
    }
  }
}
