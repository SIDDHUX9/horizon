import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath, pathToFileURL } from 'url';
import { execFileSync } from 'child_process';
import { Level } from 'level';
import { firstValueFrom } from 'rxjs';
import * as midnightJs from '@midnight-ntwrk/midnight-js';
import { deployContract } from '@midnight-ntwrk/midnight-js-contracts';
import { indexerPublicDataProvider } from '@midnight-ntwrk/midnight-js-indexer-public-data-provider';
import { levelPrivateStateProvider } from '@midnight-ntwrk/midnight-js-level-private-state-provider';
import { NodeZkConfigProvider } from '@midnight-ntwrk/midnight-js-node-zk-config-provider';
import { Transaction, CostModel } from '@midnightntwrk/ledger-v9';
import {
  createLedger9MidnightProvider,
  createLedger9WalletProvider,
  createProofProviderFromHandlers,
} from '@midnight-ntwrk/midnight-js-types';
import {
  WalletFacade,
  WalletSeeds,
  ShieldedWallet,
  UnshieldedWallet,
  PublicKey,
  createKeystore,
  DustWallet,
  CustomForkingDustWallet,
  dustVariantConfigurations,
  dustWalletProbes,
  InMemoryTransactionHistoryStorage,
  WalletEntrySchema,
  mergeWalletEntries,
  isInsufficientDustForFeeError,
  MidnightBech32m,
} from '@midnightntwrk/wallet-sdk';
import * as dustV1 from '@midnightntwrk/wallet-sdk/dust/v1';
import * as dustV2 from '@midnightntwrk/wallet-sdk/dust/v2';
import { HttpProverClient } from '@midnightntwrk/wallet-sdk-prover-client';
import { printArtifactReport, verifyArtifacts } from './lib/artifact-integrity.js';
import { loadEnvFile, resolveWalletSeedFromEnv } from './lib/wallet-seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const ENV_PATH = path.resolve(ROOT_DIR, '.env');
const COMPILED_DIR = path.resolve(ROOT_DIR, 'src/contracts/compiled');
const EXPECTED_MANIFEST_HASH =
  '64db18ecefc095c2910dee81d04561b8b1f969fbc04e678d8fd393e8f3fb5186';

loadEnvFile(ENV_PATH);

function toWsUrl(httpUrl) {
  if (httpUrl.startsWith('https://')) return `wss://${httpUrl.slice('https://'.length)}`;
  if (httpUrl.startsWith('http://')) return `ws://${httpUrl.slice('http://'.length)}`;
  return httpUrl;
}

function defaultWs(httpUrl, override) {
  if (override && override.trim()) return override.trim();
  const base = toWsUrl(httpUrl.replace(/\/+$/, ''));
  return base.endsWith('/ws') ? base : `${base}/ws`;
}

function parseCliArgs(argv) {
  let network = (process.env.MIDNIGHT_NETWORK || 'preview').toLowerCase();
  let checkOnly = false;
  let autoConfirm = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--check' || arg === '--balance-only') {
      checkOnly = true;
    } else if (arg === '--auto-confirm') {
      autoConfirm = true;
    } else if (arg === '--network' && argv[i + 1]) {
      network = argv[++i].toLowerCase();
    } else if (arg.startsWith('--network=')) {
      network = arg.slice('--network='.length).toLowerCase();
    }
  }
  return { network, checkOnly, autoConfirm };
}

function resolveEndpoints(network) {
  const proofServerUrl = process.env.MIDNIGHT_PROOF_SERVER || 'http://127.0.0.1:6300';
  if (network === 'preview') {
    const indexerHttpUrl =
      process.env.MIDNIGHT_INDEXER_GRAPHQL ||
      'https://indexer.preview.midnight.network/api/v4/graphql';
    return {
      networkId: 'preview',
      rpcUrl: process.env.MIDNIGHT_RPC_URL || 'https://rpc.preview.midnight.network',
      indexerHttpUrl,
      indexerWsUrl: defaultWs(indexerHttpUrl, process.env.MIDNIGHT_INDEXER_WS),
      proofServerUrl,
      explorerBase: 'https://preview.midnightexplorer.com',
      faucetUrl: 'https://midnight-tmnight-preview.nethermind.dev/',
    };
  }
  if (network === 'preprod') {
    const indexerHttpUrl =
      process.env.MIDNIGHT_INDEXER_GRAPHQL ||
      'https://indexer.preprod.midnight.network/api/v4/graphql';
    return {
      networkId: 'preprod',
      rpcUrl: process.env.MIDNIGHT_RPC_URL || 'https://rpc.preprod.midnight.network',
      indexerHttpUrl,
      indexerWsUrl: defaultWs(indexerHttpUrl, process.env.MIDNIGHT_INDEXER_WS),
      proofServerUrl,
      explorerBase: 'https://preprod.midnightexplorer.com',
    };
  }
  throw new Error(`Unsupported network "${network}" for headless deploy.`);
}

function formatBalances(balances) {
  const entries = Object.entries(balances || {});
  if (entries.length === 0) return '0';
  return entries
    .map(([tokenType, amount]) => {
      const label = /^0+$/.test(tokenType) ? 'NIGHT (raw units)' : `${tokenType.slice(0, 12)}...`;
      return `${amount.toString()} ${label}`;
    })
    .join(', ');
}

async function fetchText(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    return { ok: res.ok, status: res.status, body: (await res.text()).trim() };
  } catch (err) {
    return { ok: false, status: 0, body: err instanceof Error ? err.message : String(err) };
  }
}

async function main() {
  const { network, checkOnly, autoConfirm } = parseCliArgs(process.argv.slice(2));
  const endpoints = resolveEndpoints(network);

  console.log('======================================================================');
  console.log(`HORIZON HEADLESS WALLET & CONTRACT DEPLOYER (${endpoints.networkId.toUpperCase()})`);
  console.log('======================================================================');
  console.log(`Node RPC       : ${endpoints.rpcUrl}`);
  console.log(`Indexer HTTP   : ${endpoints.indexerHttpUrl}`);
  console.log(`Indexer WS     : ${endpoints.indexerWsUrl}`);
  console.log(`Proof Server   : ${endpoints.proofServerUrl}`);

  const artifacts = verifyArtifacts();
  printArtifactReport(artifacts);
  if (artifacts.manifestHash !== EXPECTED_MANIFEST_HASH) {
    throw new Error(
      `Artifact manifest hash ${artifacts.manifestHash} does not match pinned ${EXPECTED_MANIFEST_HASH}.`
    );
  }

  const { masterSeed, sourceLabel, isHexKeyFallback } = resolveWalletSeedFromEnv(process.env);
  const account = Number.parseInt(process.env.MIDNIGHT_WALLET_ACCOUNT || '0', 10) || 0;
  const addressIndex = Number.parseInt(process.env.MIDNIGHT_WALLET_INDEX || '0', 10) || 0;
  console.log(`Credential Src : ${sourceLabel} (account=${account}, index=${addressIndex})`);
  if (isHexKeyFallback) {
    console.warn(
      'Notice         : Using 32-byte MIDNIGHT_COIN_KEY fallback. Set MIDNIGHT_MNEMONIC="<24-word Lace phrase>" in .env if your funded Lace wallet uses a mnemonic.'
    );
  }

  const seeds = WalletSeeds.fromMasterSeed(masterSeed, { account, addressIndex });
  const keystore = createKeystore({ kind: 'schnorr', secret: seeds.unshielded }, endpoints.networkId);
  const txHistoryStorage = new InMemoryTransactionHistoryStorage(
    WalletEntrySchema,
    mergeWalletEntries
  );

  const walletConfig = {
    networkId: endpoints.networkId,
    indexerClientConnection: {
      indexerHttpUrl: endpoints.indexerHttpUrl,
      indexerWsUrl: endpoints.indexerWsUrl,
    },
    txHistoryStorage,
    relayURL: new URL(toWsUrl(endpoints.rpcUrl)),
    provingServerUrl: new URL(endpoints.proofServerUrl),
    skipLedgerV8DustHistory: true,
    costParameters: {
      additionalFeeOverhead: 300_000_000_000_000n,
      feeBlocksMargin: 5,
    },
  };

  console.log('\nInitializing WalletFacade & syncing against Midnight Indexer...');
  const immediateUnshielded = keystore.getBech32Address().toString();
  console.log(`Derived Unshielded Addr (immediate): ${immediateUnshielded}`);

  const facade = await WalletFacade.init({
    configuration: walletConfig,
    shielded: (cfg) => ShieldedWallet(cfg).startWithSeed(seeds.shielded),
    unshielded: (cfg) =>
      UnshieldedWallet(cfg).startWithPublicKey(PublicKey.fromKeyStore(keystore)),
    dust: (cfg) => {
      if (typeof dustV2?.SyncService?.makeEventLessSyncService === 'function') {
        const { v1, v2, migration } = dustVariantConfigurations(cfg);
        const withProbes = { ...cfg, ...dustWalletProbes(cfg) };
        return CustomForkingDustWallet(
          withProbes,
          { builder: new dustV1.V1Builder().withDefaults(), configuration: v1 },
          {
            builder: new dustV2.V2Builder()
              .withDefaults()
              .withSync(
                dustV2.SyncService.makeEventLessSyncService,
                dustV2.SyncService.makeEventLessSyncCapability
              )
              .withStartAuxDefaults()
              .withMigration(migration),
            configuration: v2,
          }
        ).startWithSeed(seeds.dust);
      }
      return DustWallet(cfg).startWithSeed(seeds.dust);
    },
  });

  let publicDataProvider = null;
  try {
    await facade.start(seeds);

    const initialState = await firstValueFrom(facade.state());
    console.log(
      `Derived Shielded Addr   (immediate): ${MidnightBech32m.encode(endpoints.networkId, initialState.shielded.address).toString()}`
    );
    console.log(
      `Derived Dust Addr       (immediate): ${MidnightBech32m.encode(endpoints.networkId, initialState.dust.address).toString()}`
    );

    let lastLog = 0;
    const progressSub = facade.state().subscribe((s) => {
      const now = Date.now();
      if (now - lastLog < 5000) return;
      lastLog = now;
      const sp = s.shielded.progress;
      const up = s.unshielded.progress;
      const dp = s.dust.progress;
      console.log(
        `Syncing... epoch=${s.activeProtocolVersion.toString()} | ` +
          `shielded=${sp.appliedIndex}/${sp.highestIndex} (conn=${sp.isConnected}, v=${s.shielded.protocolVersion}) | ` +
          `unshielded=${up.appliedId}/${up.highestTransactionId} (conn=${up.isConnected}, v=${s.unshielded.protocolVersion}) | ` +
          `dust=${dp.appliedIndex}/${dp.highestIndex} (conn=${dp.isConnected}, v=${s.dust.protocolVersion})`
      );
    });

    await Promise.all([
      facade.unshielded.waitForSyncedState(),
      facade.shielded.waitForSyncedState(),
    ]);

    let activeState = await facade.waitForSyncedState().finally(() => progressSub.unsubscribe());
    const unshieldedAddr = keystore.getBech32Address().toString();
    const shieldedAddr = MidnightBech32m.encode(
      endpoints.networkId,
      activeState.shielded.address
    ).toString();
    const dustAddr = MidnightBech32m.encode(
      endpoints.networkId,
      activeState.dust.address
    ).toString();
    let dustBalance = activeState.dust.balance(new Date());
    const registeredCount = activeState.unshielded.availableCoins.filter(
      (c) => c.meta.registeredForDustGeneration
    ).length;

    console.log('\n--- Derived Midnight Wallet Public State (No Secrets Exposed) ---');
    console.log(`Unshielded Addr : ${unshieldedAddr}`);
    console.log(`Shielded Addr   : ${shieldedAddr}`);
    console.log(`Dust Addr       : ${dustAddr}`);
    console.log(`Protocol Epoch  : ${activeState.activeProtocolVersion.toString()}`);
    console.log(
      `Unshielded Bal  : ${formatBalances(activeState.unshielded.balances)} (${activeState.unshielded.availableCoins.length} UTXOs, ${registeredCount} registered for DUST)`
    );
    console.log(
      `Shielded Bal    : ${formatBalances(activeState.shielded.balances)} (${activeState.shielded.availableCoins.length} coins)`
    );
    console.log(
      `DUST Balance    : ${dustBalance.toString()} Specks (${activeState.dust.availableCoins.length} dust UTXOs)`
    );

    if (checkOnly) {
      console.log('\nBalance check completed (--check / --balance-only).');
      return;
    }

    if (dustBalance <= 0n && activeState.unshielded.availableCoins.length > 0) {
      const unregisteredNight = activeState.unshielded.availableCoins.filter(
        (c) => !c.meta.registeredForDustGeneration && /^0+$/.test(c.utxo.type)
      );
      const nightToRegister =
        unregisteredNight.length > 0
          ? unregisteredNight
          : activeState.unshielded.availableCoins.filter(
              (c) => !c.meta.registeredForDustGeneration
            );

      if (nightToRegister.length > 0) {
        console.log(
          `\nFound ${nightToRegister.length} unregistered tNIGHT UTXO(s) and 0 DUST — registering for DUST generation...`
        );
        const register = () =>
          facade.registerNightUtxosForDustGeneration(
            nightToRegister,
            activeState.unshielded.verifyingKey,
            (data) => keystore.signDataAsync(data)
          );

        const regRecipe = await register().catch(async (error) => {
          if (!isInsufficientDustForFeeError(error) || error.estimate._tag !== 'Reachable') {
            throw error;
          }
          const waitSecs = Number(error.estimate.seconds);
          const timeoutMs = Math.max(120_000, waitSecs * 1000 + 60_000);
          console.log(
            `Waiting ~${waitSecs}s for retroactive DUST generation (${error.fee.toString()} Specks)...`
          );
          await facade.waitForGeneratedDust(nightToRegister, error.fee, { timeoutMs });
          return register();
        });

        const finalizedReg = await facade.finalizeRecipe(regRecipe);
        const regTxId = await facade.submitTransaction(finalizedReg);
        console.log(`NIGHT -> DUST registration submitted (tx=${regTxId}).`);
      }

      console.log('Waiting for registered NIGHT UTXOs to accrue DUST on-chain...');
      const deadline = Date.now() + 180_000;
      while (Date.now() < deadline) {
        activeState = await facade.waitForSyncedState();
        dustBalance = activeState.dust.balance(new Date());
        if (
          dustBalance >= 500_000_000_000_000n ||
          (activeState.dust.availableCoins.length > 0 && dustBalance > 0n)
        ) {
          break;
        }
        await new Promise((r) => setTimeout(r, 4000));
      }
      console.log(
        `Updated DUST Bal: ${dustBalance.toString()} Specks (${activeState.dust.availableCoins.length} dust UTXOs)`
      );
    }

    if (dustBalance <= 0n) {
      console.error('\nCannot deploy: derived wallet has 0 Specks of DUST on-chain for transaction fees.');
      if (endpoints.faucetUrl) {
        console.error(`Request testnet tNIGHT at ${endpoints.faucetUrl} for:\n  ${unshieldedAddr}`);
      }
      if (isHexKeyFallback) {
        console.error(
          'Or set MIDNIGHT_MNEMONIC="<your 24-word Lace phrase>" in .env so WalletFacade derives your funded Lace HD address.'
        );
      }
      process.exitCode = 1;
      return;
    }

    const [healthRes, versionRes] = await Promise.all([
      fetchText(`${endpoints.proofServerUrl}/health`),
      fetchText(`${endpoints.proofServerUrl}/version`),
    ]);
    console.log(
      `\nProof Server    : ${healthRes.ok ? 'ONLINE' : 'OFFLINE'} (version: ${versionRes.body || 'unknown'})`
    );
    if (!healthRes.ok) {
      throw new Error(
        `Proof server unreachable at ${endpoints.proofServerUrl}. Ensure Docker container midnight-proof-server is running on port 6300.`
      );
    }

    const contractMod = await import(
      pathToFileURL(path.resolve(COMPILED_DIR, 'contract/index.js')).href
    );
    const CC = midnightJs.ledger9Protocol.CompiledContract;
    const compiledContract = CC.make('horizon', contractMod.Contract).pipe(
      CC.withWitnesses({
        getBorrowerSnapshot: (context) => {
          const { snapshot } = context.privateState || {};
          if (!snapshot) {
            throw new Error(
              'No borrower snapshot has been prepared. Submit snapshot before calling requestLoan.'
            );
          }
          return [context.privateState, snapshot];
        },
      }),
      CC.withCompiledFileAssets(COMPILED_DIR)
    );

    const zkConfigProvider = new NodeZkConfigProvider(COMPILED_DIR);
    publicDataProvider = indexerPublicDataProvider({
      queryURL: endpoints.indexerHttpUrl,
      subscriptionURL: endpoints.indexerWsUrl,
    });
    const prover = new HttpProverClient({ url: new URL(endpoints.proofServerUrl) });
    const proofProvider = createProofProviderFromHandlers({
      v8: undefined,
      v9: (tx) =>
        prover.proveTransaction(
          tx.deserialize({ v9: Transaction }),
          CostModel.initialCostModel()
        ),
    });

    const coinPublicKeyHex = activeState.shielded.coinPublicKey.toHexString();
    const encryptionPublicKeyHex = activeState.shielded.encryptionPublicKey.toHexString();
    const privateStatePassword =
      process.env.MIDNIGHT_PRIVATE_STATE_PASSWORD ||
      `Hz#${crypto.randomBytes(18).toString('hex')}A9!`;

    const walletProvider = createLedger9WalletProvider({
      balanceTx: async (tx) => {
        const unboundHandle = facade.adoptTransaction(tx.serialize(), 'Unbound');
        const recipe = await facade.balanceUnboundTransaction(unboundHandle, {
          ttl: new Date(Date.now() + 30 * 60 * 1000),
        });
        const signedRecipe = await facade.signRecipe(recipe, (data) => keystore.signDataAsync(data));
        const finalizedHandle = await facade.finalizeRecipe(signedRecipe);
        return finalizedHandle.serialize();
      },
      getCoinPublicKey: () => coinPublicKeyHex,
      getEncryptionPublicKey: () => encryptionPublicKeyHex,
    });

    const midnightProvider = createLedger9MidnightProvider(async (tx) => {
      const finalizedHandle = facade.adoptTransaction(tx.serialize(), 'Finalized');
      return await facade.submitTransaction(finalizedHandle);
    });

    const providers = {
      privateStateProvider: levelPrivateStateProvider({
        midnightDbName: path.resolve(ROOT_DIR, '.midnight-level-db'),
        privateStoragePasswordProvider: () => privateStatePassword,
        accountId: coinPublicKeyHex,
        levelFactory: (name) => new Level(name),
      }),
      publicDataProvider,
      zkConfigProvider,
      proofProvider,
      walletProvider,
      midnightProvider,
      config: {
        networkId: endpoints.networkId,
        ttlSeconds: 300,
      },
    };

    console.log('\nProving, balancing, and submitting Horizon Compact contract deployment...');
    const deployed = await deployContract(providers, {
      compiledContract,
      privateStateId: 'horizon-borrower',
      initialPrivateState: {},
    });

    const rawAddr = deployed?.deployTxData?.public?.contractAddress;
    const rawTx = deployed?.deployTxData?.public?.txId;
    if (!rawAddr) {
      throw new Error('Deployment finished without returning a contract address.');
    }
    const contractAddress = rawAddr.replace(/^0x/i, '').toLowerCase();
    const txIdentifier =
      typeof rawTx === 'string'
        ? rawTx.replace(/^0x/i, '').toLowerCase()
        : Buffer.from(rawTx || []).toString('hex');

    let txHash = txIdentifier;
    if (txIdentifier.length === 66 && endpoints.indexerHttpUrl) {
      try {
        const res = await fetch(endpoints.indexerHttpUrl, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            query: 'query($a:HexEncoded!){ contractAction(address:$a){ ... on ContractDeploy { transaction { hash } } } }',
            variables: { a: contractAddress },
          }),
          signal: AbortSignal.timeout(8000),
        });
        const json = await res.json();
        const blockTxHash = json?.data?.contractAction?.transaction?.hash;
        if (typeof blockTxHash === 'string' && /^[0-9a-fA-F]{64}$/.test(blockTxHash)) {
          txHash = blockTxHash.toLowerCase();
        }
      } catch {
        // Keep the 66-hex identifier if the indexer lookup fails transiently.
      }
    }

    console.log('\n======================================================================');
    console.log('HORIZON COMPACT CONTRACT DEPLOYED ON MIDNIGHT');
    console.log('======================================================================');
    console.log(`Contract Address : ${contractAddress}`);
    console.log(`Transaction ID   : ${txIdentifier}`);
    if (txHash !== txIdentifier) {
      console.log(`Transaction Hash : ${txHash}`);
    }
    console.log(`Explorer         : ${endpoints.explorerBase}/contracts/${contractAddress}`);
    console.log('\nConfirm & pin deployment metadata:');
    console.log(`  npm run confirm:deployment -- --address ${contractAddress} --tx ${txHash}`);

    if (autoConfirm && /^[0-9a-f]{64}$/.test(contractAddress) && /^[0-9a-f]{64,66}$/.test(txHash)) {
      console.log('\nRunning confirm:deployment automatically...');
      execFileSync(
        process.execPath,
        [path.resolve(__dirname, 'confirm-deployment.js'), '--address', contractAddress, '--tx', txHash],
        {
          stdio: 'inherit',
          env: {
            ...process.env,
            MIDNIGHT_INDEXER_GRAPHQL: endpoints.indexerHttpUrl,
          },
        }
      );
    }
  } finally {
    const withTimeout = (p) =>
      Promise.race([Promise.resolve(p).catch(() => undefined), new Promise((r) => setTimeout(r, 3000))]);
    if (publicDataProvider && typeof publicDataProvider.dispose === 'function') {
      await withTimeout(publicDataProvider.dispose());
    }
    await withTimeout(facade.stop());
  }
}

main()
  .then(() => {
    process.exit(process.exitCode ?? 0);
  })
  .catch((err) => {
    console.error('\nHorizon deployment failed:', err instanceof Error ? err.message : err);
    process.exit(1);
  });
