import test from 'node:test';
import assert from 'node:assert/strict';
import { NETWORK_PRESETS, getNetworkPreset } from '../src/services/networkPresets.js';

test('getNetworkPreset resolves Preview, Preprod, Mainnet, Undeployed, and falls back to Preview', () => {
  assert.equal(getNetworkPreset('preview').indexerGraphqlUrl, 'https://indexer.preview.midnight.network/api/v4/graphql');
  assert.equal(getNetworkPreset('PREPROD').networkId, 'preprod');
  assert.equal(getNetworkPreset('mainnet').explorerBaseUrl, 'https://midnightexplorer.com');
  assert.equal(getNetworkPreset('unknown-net').networkId, NETWORK_PRESETS.preview.networkId);
});
