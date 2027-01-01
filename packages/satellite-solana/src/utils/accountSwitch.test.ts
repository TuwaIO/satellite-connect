import { lastConnectedConnectorHelpers } from '@tuwaio/orbit-core';
import { getAvailableSolanaConnectors, getConnectedSolanaConnector } from '@tuwaio/orbit-solana';
import { createSatelliteConnectStore } from '@tuwaio/satellite-core';
import { getWallets } from '@wallet-standard/app';
import type { Wallet, WalletAccount } from '@wallet-standard/base';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { satelliteSolanaAdapter } from '../adapters/solanaAdapter';
import type { ConnectorSolana, SolanaConnection } from '../types';
import { createSolanaConnectionsWatcher } from './createSolanaConnectionsWatcher';

// The real store, adapter, watcher and wallet registry with a fake wallet: the chain that ends in the wallet Pulsar signs with

const PHANTOM = 'solana:phantom';
const FIRST = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const SECOND = '4sGjMW1sUnHzSxGspuhpqLDx6wiyjNtZAMdL4VZHirAn';

const createMemoryStorage = (): Storage => {
  const items = new Map<string, string>();
  return {
    get length() {
      return items.size;
    },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => {
      items.delete(key);
    },
    setItem: (key, value) => {
      items.set(key, value);
    },
  };
};

const accountOf = (address: string): WalletAccount => ({
  address,
  publicKey: new Uint8Array(32),
  chains: ['solana:devnet'],
  features: ['solana:signAndSendTransaction', 'solana:signTransaction', 'solana:signMessage'],
});

/** A wallet that gives one account at a time, as Phantom does: the one its person has chosen. */
const createWallet = () => {
  let accounts: readonly WalletAccount[] = [accountOf(FIRST)];
  const wallet: Wallet = {
    version: '1.0.0',
    name: 'Phantom',
    icon: 'data:image/svg+xml;base64,PHN2Zy8+',
    chains: ['solana:devnet'],
    get accounts() {
      return accounts;
    },
    features: {
      'standard:connect': { version: '1.0.0', connect: async () => ({ accounts }) },
      'standard:disconnect': { version: '1.0.0', disconnect: async () => undefined },
      'standard:events': { version: '1.0.0', on: () => () => undefined },
      'solana:signAndSendTransaction': { version: '1.0.0', supportedTransactionVersions: [0] },
      'solana:signTransaction': { version: '1.0.0', supportedTransactionVersions: [0] },
      'solana:signMessage': { version: '1.0.0', signMessage: async () => [] },
    },
  };
  const choose = (address: string) => {
    accounts = [accountOf(address)];
  };
  return { wallet, choose };
};

describe('a Solana wallet whose person chooses another account', () => {
  const unregister: (() => void)[] = [];

  beforeEach(() => {
    vi.stubGlobal('window', {
      localStorage: createMemoryStorage(),
      sessionStorage: createMemoryStorage(),
      addEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    });
  });
  afterEach(() => {
    while (unregister.length > 0) unregister.pop()?.();
    vi.unstubAllGlobals();
  });

  it('is still found as the connected wallet, with the new account saved as the last connection', async () => {
    const { wallet, choose } = createWallet();
    unregister.push(getWallets().register(wallet));
    const store = createSatelliteConnectStore<ConnectorSolana, SolanaConnection>({
      adapter: satelliteSolanaAdapter({ rpcUrls: { devnet: 'https://rpc.example' } }),
    });
    const watch = () => {
      const { disconnect, updateActiveConnection } = store.getState();
      createSolanaConnectionsWatcher(
        { wallets: getAvailableSolanaConnectors() },
        { disconnect, updateActiveConnection, getState: store.getState },
      );
    };

    await store.getState().connect({ connectorType: PHANTOM, chainId: 'devnet' });
    watch();
    expect(getConnectedSolanaConnector().accounts[0].address).toBe(FIRST);

    choose(SECOND);
    watch();

    expect(store.getState().activeConnection?.address).toBe(SECOND);
    expect(lastConnectedConnectorHelpers.getLastConnectedConnector()).toEqual({
      connectorType: PHANTOM,
      chainId: 'devnet',
      address: SECOND,
    });
    expect(getConnectedSolanaConnector().accounts[0].address).toBe(SECOND);
  });
});
