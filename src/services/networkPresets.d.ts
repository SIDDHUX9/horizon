export interface NetworkPreset {
  readonly networkId: string;
  readonly label: string;
  readonly rpcUrl: string;
  readonly indexerGraphqlUrl: string;
  readonly indexerRestUrl: string;
  readonly explorerBaseUrl: string;
  readonly faucetUrl: string | null;
}

export declare const NETWORK_PRESETS: Record<string, NetworkPreset>;
export declare function getNetworkPreset(networkId?: string): NetworkPreset;
