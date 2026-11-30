/**
 * Canonical Midnight network endpoint presets for browser telemetry and explorer links.
 */

export const NETWORK_PRESETS = Object.freeze({
  preview: Object.freeze({
    networkId: 'preview',
    label: 'Midnight Preview',
    rpcUrl: 'https://rpc.preview.midnight.network',
    indexerGraphqlUrl: 'https://indexer.preview.midnight.network/api/v4/graphql',
    indexerRestUrl: 'https://preview-service-v2-01.midnightexplorer.com/api/v1',
    explorerBaseUrl: 'https://preview.midnightexplorer.com',
    faucetUrl: 'https://midnight-tmnight-preview.nethermind.dev/',
  }),
  preprod: Object.freeze({
    networkId: 'preprod',
    label: 'Midnight Preprod',
    rpcUrl: 'https://rpc.preprod.midnight.network',
    indexerGraphqlUrl: 'https://indexer.preprod.midnight.network/api/v4/graphql',
    indexerRestUrl: 'https://preprod-service-v2-01.midnightexplorer.com/api/v1',
    explorerBaseUrl: 'https://preprod.midnightexplorer.com',
    faucetUrl: null,
  }),
  undeployed: Object.freeze({
    networkId: 'undeployed',
    label: 'Local Devnet',
    rpcUrl: 'http://127.0.0.1:9944',
    indexerGraphqlUrl: 'http://127.0.0.1:8088/api/v4/graphql',
    indexerRestUrl: 'http://127.0.0.1:8088/api/v1',
    explorerBaseUrl: 'http://127.0.0.1:8080',
    faucetUrl: null,
  }),
  mainnet: Object.freeze({
    networkId: 'mainnet',
    label: 'Midnight Mainnet',
    rpcUrl: 'https://rpc.midnight.network',
    indexerGraphqlUrl: 'https://indexer.midnight.network/api/v4/graphql',
    indexerRestUrl: 'https://midnightexplorer.com/api/v1',
    explorerBaseUrl: 'https://midnightexplorer.com',
    faucetUrl: null,
  }),
});

export function getNetworkPreset(networkId = 'preview') {
  const key = String(networkId || 'preview').trim().toLowerCase();
  return NETWORK_PRESETS[key] || NETWORK_PRESETS.preview;
}
