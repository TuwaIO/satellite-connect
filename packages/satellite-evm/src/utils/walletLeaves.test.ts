import { type ConnectorType, lastConnectedConnectorHelpers } from '@tuwaio/orbit-core';
import { createSatelliteConnectStore, type SatelliteConnectionGate } from '@tuwaio/satellite-core';
import {
  type Config,
  createConfig,
  createStorage,
  getConnection,
  http,
  injected,
  noopStorage,
  reconnect,
} from '@wagmi/core';
import type { EIP1193Provider } from 'viem';
import { mainnet } from 'viem/chains';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { satelliteEVMAdapter } from '../adapters/evmAdapter';
import type { ConnectorEVM, EVMConnection } from '../types';
import { createEVMConnectionsWatcher } from './createEVMConnectionsWatcher';

// No RPC requests: the store checks every new connection for contract code
vi.mock('./checkIsWalletAddressContract', () => ({
  checkIsWalletAddressContract: vi.fn().mockResolvedValue(false),
}));

// The real store, adapter, watcher and wagmi with fake injected wallets, two of them connected at once

const METAMASK = 'evm:metamask';
const RABBY = 'evm:rabbywallet';
const FIRST = '0x1111111111111111111111111111111111111111';
const SECOND = '0x2222222222222222222222222222222222222222';
const THIRD = '0x3333333333333333333333333333333333333333';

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

const createWallet = (rdns: string, name: string, address: `0x${string}`) => {
  let accounts: `0x${string}`[] = [address];
  const log: string[] = [];
  const listeners = new Map<string, Set<(value: unknown) => void>>();
  const provider = {
    async request({ method }: { method: string }) {
      log.push(method);
      switch (method) {
        case 'eth_accounts':
          return accounts;
        case 'eth_requestAccounts':
          if (accounts.length === 0) accounts = [address];
          return accounts;
        case 'eth_chainId':
          return '0x1';
        case 'wallet_revokePermissions':
          accounts = [];
          return null;
        default:
          throw Object.assign(new Error(`Unsupported method ${method}`), { code: 4200 });
      }
    },
    on(event: string, listener: (value: unknown) => void) {
      if (!listeners.has(event)) listeners.set(event, new Set());
      listeners.get(event)!.add(listener);
    },
    removeListener(event: string, listener: (value: unknown) => void) {
      listeners.get(event)?.delete(listener);
    },
  };
  /** The person chooses other accounts in the wallet, or none: disconnects the site there. */
  const choose = (...chosen: `0x${string}`[]) => {
    accounts = chosen;
    listeners.get('accountsChanged')?.forEach((listener) => listener(chosen));
  };
  const connector = injected({ target: () => ({ id: rdns, name, provider: provider as unknown as EIP1193Provider }) });
  return { connector, choose, log };
};

const setup = async (options: { gate?: SatelliteConnectionGate<EVMConnection> } = {}) => {
  const metaMask = createWallet('io.metamask', 'MetaMask', FIRST);
  const rabby = createWallet('io.rabby', 'Rabby Wallet', SECOND);
  const config: Config = createConfig({
    chains: [mainnet],
    connectors: [rabby.connector, metaMask.connector],
    transports: { [mainnet.id]: http() },
    storage: createStorage({ storage: noopStorage }),
    multiInjectedProviderDiscovery: false,
  });
  const store = createSatelliteConnectStore<ConnectorEVM, EVMConnection>({
    adapter: satelliteEVMAdapter(config, [mainnet]),
  });
  await store.getState().connect({ connectorType: RABBY, chainId: 1 });
  await store.getState().connect({ connectorType: METAMASK, chainId: 1 });
  const { disconnect, updateActiveConnection } = store.getState();
  unwatch.push(
    createEVMConnectionsWatcher(
      { wagmiConfig: config },
      { disconnect, updateActiveConnection, getState: store.getState },
    ),
  );
  store.getState().setConnectionGate(options.gate);
  const active = () => store.getState().activeConnection;
  const connected = () => Object.keys(store.getState().connections);
  /** Until the store has dealt with what the wallet reported. */
  const settled = async () => {
    await vi.waitFor(() => expect(store.getState().disconnecting).toBe(false));
    await new Promise((resolve) => setTimeout(resolve, 20));
  };
  return { config, store, metaMask, rabby, active, connected, settled };
};

const saved = () => lastConnectedConnectorHelpers.getLastConnectedConnector();
const unwatch: (() => void)[] = [];

beforeEach(() => {
  vi.stubGlobal('window', { localStorage: createMemoryStorage(), sessionStorage: createMemoryStorage() });
});
afterEach(() => {
  while (unwatch.length > 0) unwatch.pop()?.();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('a wallet that disconnects the site itself while another EVM wallet is connected', () => {
  it('hands over to the other one, as wagmi does', async () => {
    const { config, metaMask, active, connected, settled } = await setup();
    expect(active()?.connectorType).toBe(METAMASK);

    metaMask.choose();
    await settled();

    expect(connected()).toEqual([RABBY]);
    expect(active()).toMatchObject({ connectorType: RABBY, address: SECOND });
    expect(getConnection(config).address).toBe(SECOND);
    expect(saved()).toEqual({ connectorType: RABBY, chainId: 1, address: SECOND });
  });

  it('hands over through the gate, once', async () => {
    const gate = vi.fn();
    const { metaMask, active, settled } = await setup({ gate });

    metaMask.choose();
    await settled();

    expect(gate).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ connectorType: RABBY }), {
      isRestore: false,
    });
    expect(active()?.connectorType).toBe(RABBY);
  });

  it('hands over to the account the other one has by now', async () => {
    const { rabby, metaMask, active, settled } = await setup();

    rabby.choose(THIRD);
    metaMask.choose();
    await settled();

    expect(active()).toMatchObject({ connectorType: RABBY, address: THIRD });
    expect(saved()?.address).toBe(THIRD);
  });

  it('leaves the active wallet as it is when the other one goes, which is then connected anew', async () => {
    const { store, rabby, active, connected, settled } = await setup();

    rabby.choose();
    await settled();
    expect(connected()).toEqual([METAMASK]);
    expect(active()?.connectorType).toBe(METAMASK);

    await store.getState().connect({ connectorType: RABBY, chainId: 1 });
    expect(active()).toMatchObject({ connectorType: RABBY, address: SECOND });
  });

  it('is not taken for gone when it changes its account', async () => {
    const { metaMask, active, connected, settled } = await setup();

    metaMask.choose(THIRD);
    await settled();

    expect(connected()).toEqual([RABBY, METAMASK]);
    expect(active()).toMatchObject({ connectorType: METAMASK, address: THIRD });
  });
});

// `WagmiProvider` reconnects the wallets of its own storage after a page load, and wagmi starts the list of its connections
// anew with the first of them
describe('a wallet that is missing from the list while wagmi reconnects', () => {
  it('stays connected, with its permission', async () => {
    const metaMask = createWallet('io.metamask', 'MetaMask', FIRST);
    const rabby = createWallet('io.rabby', 'Rabby Wallet', SECOND);
    const config = createConfig({
      chains: [mainnet],
      connectors: [rabby.connector, metaMask.connector],
      transports: { [mainnet.id]: http() },
      storage: createStorage({ storage: noopStorage }),
      multiInjectedProviderDiscovery: false,
    });
    const store = createSatelliteConnectStore<ConnectorEVM, EVMConnection>({
      adapter: satelliteEVMAdapter(config, [mainnet]),
    });
    const { disconnect, updateActiveConnection } = store.getState();
    const lists: string[][] = [];
    unwatch.push(
      createEVMConnectionsWatcher(
        { wagmiConfig: config },
        { disconnect, updateActiveConnection, getState: store.getState },
      ),
      config.subscribe(
        ({ connections }) => [...connections.values()].map(({ connector }) => connector.name),
        (names) => lists.push(names),
        { equalityFn: (one, other) => one.join() === other.join() },
      ),
    );

    // wagmi asks Rabby first, which answers after Satellite has connected MetaMask
    const answer = Promise.withResolvers<boolean>();
    vi.spyOn(config.connectors[0], 'isAuthorized').mockReturnValueOnce(answer.promise);
    const reconnecting = reconnect(config);
    await store.getState().connect({ connectorType: METAMASK, chainId: 1 });
    answer.resolve(true);
    await reconnecting;
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(lists).toEqual([['MetaMask'], ['Rabby Wallet'], ['Rabby Wallet', 'MetaMask']]);
    expect(store.getState().activeConnection).toMatchObject({ connectorType: METAMASK, address: FIRST });
    expect(metaMask.log).not.toContain('wallet_revokePermissions');
  });
});

describe('every wallet disconnected at once, as on a sign-out', () => {
  it('asks none of them to take over', async () => {
    const gate = vi.fn();
    const { store, settled } = await setup();
    // The active wallet goes first
    await store.getState().switchConnection(RABBY);
    store.getState().setConnectionGate(gate);

    await store.getState().disconnectAll();
    await settled();

    expect(gate).not.toHaveBeenCalled();
    expect(store.getState().activeConnection).toBeUndefined();
    expect(store.getState().connections).toEqual({} as Record<ConnectorType, EVMConnection>);
  });
});
