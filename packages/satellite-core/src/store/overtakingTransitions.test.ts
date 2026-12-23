import { ConnectorType, lastConnectedConnectorHelpers, OrbitAdapter } from '@tuwaio/orbit-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { BaseConnector, SatelliteAdapter } from '../types';
import { createSatelliteConnectStore } from './satelliteConnectStore';

const METAMASK = 'evm:metamask' as ConnectorType;
const RABBY = 'evm:rabbywallet' as ConnectorType;
const COINBASE = 'evm:coinbasewallet' as ConnectorType;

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

const connectionOf = (connectorType: ConnectorType): BaseConnector => ({
  connectorType,
  address: `address of ${connectorType}`,
  chainId: 1,
  rpcURL: 'https://rpc.example',
  isContractAddress: false,
  isConnected: true,
});

/** Something slow, such as a wallet or a person: stays open until the test ends it. */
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
    key: OrbitAdapter.EVM,
    getConnectors: () => ({ adapter: OrbitAdapter.EVM, connectors: [] }),
    connect: vi.fn(async ({ connectorType }: { connectorType: ConnectorType }) => connectionOf(connectorType)),
    disconnect: vi.fn(async () => undefined as void),
    checkAndSwitchNetwork: vi.fn().mockResolvedValue(undefined),
    getBalance: vi.fn().mockResolvedValue({ value: '1', symbol: 'ETH' }),
    getExplorerUrl: vi.fn().mockReturnValue(undefined),
    switchConnection: vi.fn(async () => undefined as void),
  }) satisfies SatelliteAdapter<{ name: string }, BaseConnector>;

/** A store whose wallets connected in this order, so the last one is active. */
const storeWith = async (...wallets: ConnectorType[]) => {
  const adapter = createAdapter();
  const store = createSatelliteConnectStore({ adapter });
  for (const connectorType of wallets) await store.getState().connect({ connectorType, chainId: 1 });
  const active = () => store.getState().activeConnection?.connectorType;
  const connected = () => Object.keys(store.getState().connections);
  return { adapter, store, active, connected };
};

const lastSaved = () => lastConnectedConnectorHelpers.getLastConnectedConnector()?.connectorType;

/** Asks each wallet, and lets the test answer for it: `answers.get(wallet)`. */
const gateOf = () => {
  const answers = new Map<ConnectorType, ReturnType<typeof pending>>();
  const gate = vi.fn((connection: { connectorType: ConnectorType }) => {
    const answer = pending();
    answers.set(connection.connectorType, answer);
    return answer.promise;
  });
  const asked = () => gate.mock.calls.map(([connection]) => connection.connectorType);
  return { gate, answers, asked };
};

beforeEach(() => {
  vi.stubGlobal('window', { localStorage: createMemoryStorage(), sessionStorage: createMemoryStorage() });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// An extension disconnects within milliseconds, WalletConnect within seconds. The wallet reports its network meanwhile, or
// the node answers whether it is a contract, and each of those replaces the object of the connection
describe('a wallet that is updated while it disconnects', () => {
  const disconnectSlowly = async (
    wallets: ConnectorType[],
    during: (store: Awaited<ReturnType<typeof storeWith>>) => void,
  ) => {
    const setup = await storeWith(...wallets);
    const slow = pending();
    setup.adapter.disconnect.mockImplementationOnce(() => slow.promise);
    const disconnecting = setup.store.getState().disconnect(wallets.at(-1));
    await vi.waitFor(() => expect(setup.adapter.disconnect).toHaveBeenCalledTimes(1));
    during(setup);
    slow.done();
    await disconnecting;
    return setup;
  };
  const changeNetwork =
    (connectorType: ConnectorType) =>
    ({ store }: Awaited<ReturnType<typeof storeWith>>) =>
      store.getState().updateActiveConnection({ connectorType, chainId: 10 });

  it('is gone afterwards, and so is the last connection', async () => {
    const { connected, active } = await disconnectSlowly([METAMASK], changeNetwork(METAMASK));

    expect(connected()).toEqual([]);
    expect(active()).toBeUndefined();
    expect(lastSaved()).toBeUndefined();
  });

  it('hands over to the other wallet', async () => {
    const { connected, active } = await disconnectSlowly([METAMASK, RABBY], changeNetwork(RABBY));

    expect(connected()).toEqual([METAMASK]);
    expect(active()).toBe(METAMASK);
    expect(lastSaved()).toBe(METAMASK);
  });

  it('is gone also when another wallet was chosen meanwhile', async () => {
    let choosing: Promise<void> | undefined;
    const { connected, active } = await disconnectSlowly([METAMASK, COINBASE, RABBY], (setup) => {
      changeNetwork(RABBY)(setup);
      choosing = setup.store.getState().switchConnection(COINBASE);
    });
    await choosing;

    expect(connected()).toEqual([METAMASK, COINBASE]);
    expect(active()).toBe(COINBASE);
  });

  it('stays when it is a new connection of the same wallet', async () => {
    const { store, adapter, active } = await storeWith(METAMASK);
    const slow = pending();
    adapter.disconnect.mockImplementationOnce(() => slow.promise);
    const disconnecting = store.getState().disconnect(METAMASK);
    await vi.waitFor(() => expect(adapter.disconnect).toHaveBeenCalledTimes(1));

    await store.getState().disconnectAll();
    await store.getState().connect({ connectorType: METAMASK, chainId: 1 });
    slow.done();
    await disconnecting;

    expect(active()).toBe(METAMASK);
    expect(store.getState().connections[METAMASK]).toBe(store.getState().activeConnection);
  });
});

describe('changes of the active wallet that overtake each other', () => {
  it('keeps the wallet connected while a switch to another one was waiting for its person', async () => {
    const { store, active } = await storeWith(METAMASK, RABBY);
    const { gate, answers } = gateOf();
    store.getState().setConnectionGate(gate);
    const switching = store.getState().switchConnection(METAMASK);
    await vi.waitFor(() => expect(answers.has(METAMASK)).toBe(true));

    const connecting = store.getState().connect({ connectorType: COINBASE, chainId: 1 });
    await vi.waitFor(() => expect(answers.has(COINBASE)).toBe(true));
    answers.get(COINBASE)!.done();
    await connecting;
    answers.get(METAMASK)!.done();
    await switching;

    expect(active()).toBe(COINBASE);
    expect(lastSaved()).toBe(COINBASE);
  });

  it('shows no refusal of a wallet the user has moved on from', async () => {
    const { store, active } = await storeWith(METAMASK, RABBY);
    const { gate, answers } = gateOf();
    store.getState().setConnectionGate(gate);
    const switching = store.getState().switchConnection(METAMASK);
    await vi.waitFor(() => expect(answers.has(METAMASK)).toBe(true));

    const connecting = store.getState().connect({ connectorType: COINBASE, chainId: 1 });
    await vi.waitFor(() => expect(answers.has(COINBASE)).toBe(true));
    answers.get(COINBASE)!.done();
    await connecting;
    answers.get(METAMASK)!.fail(new Error('User rejected the signature'));
    await switching;

    expect(active()).toBe(COINBASE);
    expect(store.getState().connectionError).toBeUndefined();
  });

  it('asks nothing of a wallet the user has moved on from while the adapter was switching to it', async () => {
    const { store, adapter, active } = await storeWith(METAMASK, RABBY);
    const slow = pending();
    adapter.switchConnection.mockImplementationOnce(() => slow.promise);
    const { gate, answers, asked } = gateOf();
    store.getState().setConnectionGate(gate);
    const switching = store.getState().switchConnection(METAMASK);

    const connecting = store.getState().connect({ connectorType: COINBASE, chainId: 1 });
    await vi.waitFor(() => expect(answers.has(COINBASE)).toBe(true));
    answers.get(COINBASE)!.done();
    await connecting;
    slow.done();
    await switching;

    expect(asked()).toEqual([COINBASE]);
    expect(active()).toBe(COINBASE);
  });

  it('asks only the wallet chosen during a disconnect, not the next one in the list', async () => {
    const { store, adapter, active } = await storeWith(METAMASK, COINBASE, RABBY);
    const slow = pending();
    adapter.disconnect.mockImplementationOnce(() => slow.promise);
    const { gate, answers, asked } = gateOf();
    store.getState().setConnectionGate(gate);
    const disconnecting = store.getState().disconnect(RABBY);
    await vi.waitFor(() => expect(adapter.disconnect).toHaveBeenCalledTimes(1));

    const switching = store.getState().switchConnection(COINBASE);
    await vi.waitFor(() => expect(answers.has(COINBASE)).toBe(true));
    slow.done();
    await disconnecting;
    expect(asked()).toEqual([COINBASE]);
    expect(active()).toBeUndefined();

    answers.get(COINBASE)!.done();
    await switching;
    expect(active()).toBe(COINBASE);
  });

  it('does not show the next wallet of the list once the user has chosen another one', async () => {
    const { store, active } = await storeWith(METAMASK, COINBASE, RABBY);
    const { gate, answers } = gateOf();
    store.getState().setConnectionGate(gate);
    const disconnecting = store.getState().disconnect(RABBY);
    await vi.waitFor(() => expect(answers.has(METAMASK)).toBe(true));

    const switching = store.getState().switchConnection(COINBASE);
    await vi.waitFor(() => expect(answers.has(COINBASE)).toBe(true));
    answers.get(METAMASK)!.done();
    await disconnecting;
    expect(active()).toBeUndefined();

    answers.get(COINBASE)!.done();
    await switching;
    expect(active()).toBe(COINBASE);
  });

  it('neither shows nor saves a wallet that passes while everything is being disconnected', async () => {
    const { store, adapter, active } = await storeWith(METAMASK, RABBY);
    const { gate, answers } = gateOf();
    store.getState().setConnectionGate(gate);
    const switching = store.getState().switchConnection(METAMASK);
    await vi.waitFor(() => expect(answers.has(METAMASK)).toBe(true));

    const slow = pending();
    adapter.disconnect.mockImplementationOnce(() => slow.promise);
    const leaving = store.getState().disconnectAll();
    answers.get(METAMASK)!.done();
    await switching;
    expect(active()).toBe(RABBY);
    expect(lastSaved()).toBe(RABBY);

    slow.done();
    await leaving;
    expect(active()).toBeUndefined();
  });

  // The watcher of a chain tells the store of a wallet that has left while the others are still leaving: on a sign-out the next
  // one was then asked to sign in
  it('asks no wallet to take over while everything is being disconnected', async () => {
    const { store, adapter, active, connected } = await storeWith(METAMASK, RABBY);
    const gate = vi.fn();
    store.getState().setConnectionGate(gate);
    const slow = pending();
    adapter.disconnect.mockImplementationOnce(() => slow.promise);
    const leaving = store.getState().disconnectAll();
    await vi.waitFor(() => expect(adapter.disconnect).toHaveBeenCalledTimes(1));

    await store.getState().disconnect(RABBY);
    expect(gate).not.toHaveBeenCalled();
    expect(active()).toBeUndefined();

    slow.done();
    await leaving;
    expect(connected()).toEqual([]);
  });

  it('asks again once everything has been disconnected, also after a failure', async () => {
    const { store, adapter, active } = await storeWith(METAMASK, RABBY);
    adapter.disconnect.mockRejectedValueOnce(new Error('The wallet is gone'));
    await store.getState().disconnectAll();

    await store.getState().connect({ connectorType: METAMASK, chainId: 1 });
    await store.getState().connect({ connectorType: RABBY, chainId: 1 });
    const gate = vi.fn();
    store.getState().setConnectionGate(gate);
    await store.getState().disconnect(RABBY);

    expect(gate).toHaveBeenCalledOnce();
    expect(active()).toBe(METAMASK);
  });

  it('shows no refusal once everything is disconnected', async () => {
    const { store, adapter } = await storeWith(METAMASK, RABBY);
    const { gate, answers } = gateOf();
    store.getState().setConnectionGate(gate);
    const slow = pending();
    adapter.disconnect.mockImplementationOnce(() => slow.promise);
    const leaving = store.getState().disconnectAll();
    const switching = store.getState().switchConnection(METAMASK);
    await vi.waitFor(() => expect(answers.has(METAMASK)).toBe(true));
    slow.done();
    await leaving;

    answers.get(METAMASK)!.fail(new Error('User rejected the signature'));
    await switching;

    expect(store.getState().connectionError).toBeUndefined();
  });
});

// The gate can be a sign-in, whose person may answer in five minutes or never
describe('a disconnect while the wallet that takes over is asked', () => {
  /** Rabby has left, and MetaMask is asked. */
  const askNext = async () => {
    const setup = await storeWith(METAMASK, COINBASE, RABBY);
    const { gate, answers, asked } = gateOf();
    setup.store.getState().setConnectionGate(gate);
    const disconnecting = setup.store.getState().disconnect(RABBY);
    await vi.waitFor(() => expect(asked()).toEqual([METAMASK]));
    return { ...setup, answers, asked, disconnecting };
  };

  // Not to be turned round: for a watcher of the session, as in Nova Connect, a moment with no active wallet is a sign-out. It
  // ended the session of the wallet that left and with it the sign-in of the next one, which then stood connected with none
  it('keeps the wallet that left as the active one until the answer, then changes them in one step', async () => {
    const { store, active, answers, disconnecting } = await askNext();
    const seen: (string | undefined)[] = [];
    store.subscribe(({ activeConnection }) => seen.push(activeConnection?.connectorType));
    expect(active()).toBe(RABBY);

    answers.get(METAMASK)!.done();
    await disconnecting;

    expect([...new Set(seen)]).toEqual([METAMASK]);
    expect(lastSaved()).toBe(METAMASK);
  });

  it('disconnects everything without waiting for the answer', async () => {
    const { store, active, connected, disconnecting } = await askNext();

    await store.getState().disconnect();
    await disconnecting;

    expect(connected()).toEqual([]);
    expect(active()).toBeUndefined();
    expect(lastSaved()).toBeUndefined();
    expect(store.getState().disconnecting).toBe(false);
  });

  it('disconnects the wallet that is asked, and asks no other one', async () => {
    const { store, active, connected, asked, disconnecting } = await askNext();

    await store.getState().disconnect(METAMASK);
    await disconnecting;

    expect(asked()).toEqual([METAMASK]);
    expect(connected()).toEqual([COINBASE]);
    expect(active()).toBeUndefined();
    expect(store.getState().disconnecting).toBe(false);
  });

  it('stays `disconnecting` until the later one is done too', async () => {
    const { store, adapter, disconnecting } = await askNext();
    const slow = pending();
    adapter.disconnect.mockImplementationOnce(() => slow.promise);

    const later = store.getState().disconnect(METAMASK);
    await disconnecting;
    expect(store.getState().disconnecting).toBe(true);

    slow.done();
    await later;
    expect(store.getState().disconnecting).toBe(false);
  });

  it('goes on waiting when the wallet that left is reported again, as a watcher may', async () => {
    const { store, adapter, active, asked, answers, disconnecting } = await askNext();

    await store.getState().disconnect(RABBY);
    expect(adapter.disconnect).toHaveBeenCalledTimes(1);
    answers.get(METAMASK)!.done();
    await disconnecting;

    expect(asked()).toEqual([METAMASK]);
    expect(active()).toBe(METAMASK);
  });

  it('goes on waiting when a wallet is named that is not connected', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { store, active, answers, disconnecting } = await askNext();

    await store.getState().disconnect('evm:phantom');
    expect(store.getState().disconnecting).toBe(true);
    answers.get(METAMASK)!.done();
    await disconnecting;

    expect(active()).toBe(METAMASK);
    expect(store.getState().disconnecting).toBe(false);
  });

  it('is over once another wallet has connected', async () => {
    const { store, active, connected, answers, disconnecting } = await askNext();
    const PHANTOM = 'evm:phantom' as ConnectorType;

    const connecting = store.getState().connect({ connectorType: PHANTOM, chainId: 1 });
    await vi.waitFor(() => expect(answers.has(PHANTOM)).toBe(true));
    answers.get(PHANTOM)!.done();
    await connecting;
    await disconnecting;

    expect(connected()).toEqual([METAMASK, COINBASE, PHANTOM]);
    expect(active()).toBe(PHANTOM);
    expect(lastSaved()).toBe(PHANTOM);
    expect(store.getState().disconnecting).toBe(false);
  });

  it('is over once another connected wallet is chosen', async () => {
    const { store, active, connected, answers, disconnecting } = await askNext();

    const switching = store.getState().switchConnection(COINBASE);
    await disconnecting;
    expect(connected()).toEqual([METAMASK, COINBASE]);

    await vi.waitFor(() => expect(answers.has(COINBASE)).toBe(true));
    answers.get(COINBASE)!.done();
    await switching;
    expect(active()).toBe(COINBASE);
    expect(lastSaved()).toBe(COINBASE);
  });

  it('is the only time a second disconnect goes ahead: beside a running one it is ignored, as before', async () => {
    const { store, adapter, connected, answers, disconnecting } = await askNext();
    answers.get(METAMASK)!.done();
    await disconnecting;
    const slow = pending();
    adapter.disconnect.mockImplementationOnce(() => slow.promise);

    const running = store.getState().disconnect(METAMASK);
    await store.getState().disconnect(COINBASE);
    expect(connected()).toEqual([METAMASK, COINBASE]);

    slow.done();
    await vi.waitFor(() => expect(answers.has(COINBASE)).toBe(true));
    answers.get(COINBASE)!.done();
    await running;
    expect(connected()).toEqual([COINBASE]);
  });

  // It came back on the next page load, although its person had disconnected it
  it('forgets the wallet that left when the next one is refused', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { active, answers, disconnecting } = await askNext();
    expect(lastSaved()).toBe(RABBY);

    answers.get(METAMASK)!.fail(new Error('User rejected the signature'));
    await disconnecting;

    expect(active()).toBeUndefined();
    expect(lastSaved()).toBeUndefined();
  });
});
