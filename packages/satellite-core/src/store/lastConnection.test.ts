import { ConnectorType, lastConnectedConnectorHelpers, OrbitAdapter } from '@tuwaio/orbit-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { BaseConnector, ConnectedCallback, SatelliteAdapter } from '../types';
import { createSatelliteConnectStore } from './satelliteConnectStore';

const PHANTOM = 'solana:phantom' as ConnectorType;
const SOLFLARE = 'solana:solflare' as ConnectorType;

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

const addressOf = (connectorType: ConnectorType) => `address of ${connectorType}`;

const connectionOf = (connectorType: ConnectorType): BaseConnector => ({
  connectorType,
  address: addressOf(connectorType),
  chainId: 'devnet',
  rpcURL: 'https://rpc.example',
  isContractAddress: false,
  isConnected: true,
});

/** Something slow, such as a node or a person: stays open until the test ends it. */
const pending = () => {
  let done!: () => void;
  let fail!: (error: unknown) => void;
  const promise = new Promise<void>((resolve, reject) => {
    done = resolve;
    fail = reject;
  });
  return { promise, done, fail };
};

const createAdapter = () =>
  ({
    key: OrbitAdapter.SOLANA,
    getConnectors: () => ({ adapter: OrbitAdapter.SOLANA, connectors: [] }),
    connect: vi.fn(async ({ connectorType }: { connectorType: ConnectorType }) => connectionOf(connectorType)),
    disconnect: vi.fn(async () => undefined as void),
    checkAndSwitchNetwork: vi.fn().mockResolvedValue(undefined),
    getBalance: vi.fn().mockResolvedValue({ value: '1', symbol: 'SOL' }),
    getExplorerUrl: vi.fn().mockReturnValue(undefined),
    checkIsContractAddress: vi.fn(async () => false),
  }) satisfies SatelliteAdapter<{ name: string }, BaseConnector>;

const createStoreWith = (callbackAfterConnected?: ConnectedCallback<BaseConnector>) => {
  const adapter = createAdapter();
  const store = createSatelliteConnectStore({ adapter, callbackAfterConnected });
  const connect = (connectorType: ConnectorType) => store.getState().connect({ connectorType, chainId: 'devnet' });
  return { adapter, store, connect };
};

const saved = () => lastConnectedConnectorHelpers.getLastConnectedConnector();

beforeEach(() => {
  vi.stubGlobal('window', { localStorage: createMemoryStorage(), sessionStorage: createMemoryStorage() });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// The wallet of a page load is restored from it, and Pulsar finds the Solana wallet that signs by its address
describe('the last connection of a wallet that changes', () => {
  it('follows the account, on the chain it had', async () => {
    const { store, connect } = createStoreWith();
    await connect(PHANTOM);

    // As the watcher of a Solana wallet reports it: an account, and nothing of a chain
    store.getState().updateActiveConnection({ address: 'another account', isConnected: true });

    expect(saved()).toEqual({ connectorType: PHANTOM, chainId: 'devnet', address: 'another account' });
  });

  it('follows the chain, with the account it had', async () => {
    const { store, connect } = createStoreWith();
    await connect(PHANTOM);

    store.getState().updateActiveConnection({ connectorType: PHANTOM, chainId: 'mainnet' });

    expect(saved()).toEqual({ connectorType: PHANTOM, chainId: 'mainnet', address: addressOf(PHANTOM) });
  });

  it('stays that of the active wallet when another one changes its account', async () => {
    const { store, connect } = createStoreWith();
    await connect(PHANTOM);
    await connect(SOLFLARE);

    store.getState().updateActiveConnection({ connectorType: PHANTOM, address: 'another account' });

    expect(store.getState().connections[PHANTOM]?.address).toBe('another account');
    expect(saved()).toEqual({ connectorType: SOLFLARE, chainId: 'devnet', address: addressOf(SOLFLARE) });
  });

  it('is not written by a change of anything else, as while the callback of a connect is still running', async () => {
    const signIn = pending();
    const { store, connect } = createStoreWith(() => signIn.promise);
    const connecting = connect(PHANTOM);
    await vi.waitFor(() => expect(store.getState().activeConnection).toBeDefined());

    store.getState().updateActiveConnection({ isContractAddress: true });
    expect(saved()).toBeUndefined();

    signIn.done();
    await connecting;
    expect(saved()).toEqual({ connectorType: PHANTOM, chainId: 'devnet', address: addressOf(PHANTOM) });
  });
});
