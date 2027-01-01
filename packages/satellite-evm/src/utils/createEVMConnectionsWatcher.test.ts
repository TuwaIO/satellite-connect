import { ConnectorType, OrbitAdapter } from '@tuwaio/orbit-core';
import type { SatelliteSiwxState } from '@tuwaio/satellite-core';
import type { Config } from '@wagmi/core';
import * as wagmiCore from '@wagmi/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createEVMConnectionsWatcher } from './createEVMConnectionsWatcher';

vi.mock('@wagmi/core', () => ({
  watchConnections: vi.fn(),
  getConnection: vi.fn(),
  signMessage: vi.fn(),
}));

const OLD_ADDRESS = '0xAb5801a7D398351b8bE11C439e05C5B3259aeC9B';
const NEW_ADDRESS = '0x1111111111111111111111111111111111111111';
const MATCHING_ADDRESS = '0x2222222222222222222222222222222222222222';

/** The list wagmi reports while MetaMask is the only connected wallet. */
const metaMaskOnly = (address: string) => [
  { accounts: [address], chainId: 1, connector: { uid: 'metamask-uid', name: 'MetaMask' } },
];

describe('createEVMConnectionsWatcher', () => {
  const mockWagmiConfig = {} as Config;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('triggers disconnect on initial SIWX rejection', () => {
    const disconnect = vi.fn();
    const updateActiveConnection = vi.fn();

    createEVMConnectionsWatcher(
      {
        wagmiConfig: mockWagmiConfig,
        siwx: {
          enabled: true,
          isSignedIn: false,
          isRejected: true,
        },
      },
      {
        activeConnection: {
          connectorType: `${OrbitAdapter.EVM}:metamask` as ConnectorType,
          address: '0x123',
          chainId: 1,
          rpcURL: 'https://rpc',
          isContractAddress: false,
          isConnected: true,
        },
        disconnect,
        connectionError: undefined,
        updateActiveConnection,
      },
    );

    expect(disconnect).toHaveBeenCalledWith(`${OrbitAdapter.EVM}:metamask`);
  });

  it('disconnects if account switches to an address not matching the SIWX session', () => {
    let changeHandler: ((connections: any[], prevConnections: any[]) => void) | undefined;

    vi.mocked(wagmiCore.watchConnections).mockImplementation((_config, options) => {
      changeHandler = options.onChange as any;
      return () => {};
    });

    vi.mocked(wagmiCore.getConnection).mockReturnValue({
      address: NEW_ADDRESS,
      chainId: 1,
      isConnected: true,
      connector: { name: 'MetaMask' } as any,
    } as any);

    const disconnect = vi.fn();
    const updateActiveConnection = vi.fn();

    createEVMConnectionsWatcher(
      {
        wagmiConfig: mockWagmiConfig,
        siwx: {
          enabled: true,
          isSignedIn: true,
          address: `eip155:1:${OLD_ADDRESS}`,
        },
      },
      {
        activeConnection: {
          connectorType: `${OrbitAdapter.EVM}:metamask` as ConnectorType,
          address: OLD_ADDRESS,
          chainId: 1,
          rpcURL: 'https://rpc',
          isContractAddress: false,
          isConnected: true,
        },
        disconnect,
        connectionError: undefined,
        updateActiveConnection,
      },
    );

    expect(changeHandler).toBeDefined();
    // Simulate wagmi connection change
    changeHandler!(metaMaskOnly(NEW_ADDRESS), metaMaskOnly(OLD_ADDRESS));

    expect(disconnect).toHaveBeenCalledWith(`${OrbitAdapter.EVM}:metamask`);
  });

  it('does not disconnect if new address matches active SIWX session', () => {
    let changeHandler: ((connections: any[], prevConnections: any[]) => void) | undefined;

    vi.mocked(wagmiCore.watchConnections).mockImplementation((_config, options) => {
      changeHandler = options.onChange as any;
      return () => {};
    });

    vi.mocked(wagmiCore.getConnection).mockReturnValue({
      address: MATCHING_ADDRESS,
      chainId: 1,
      isConnected: true,
      connector: { name: 'MetaMask' } as any,
    } as any);

    const disconnect = vi.fn();
    const updateActiveConnection = vi.fn();

    createEVMConnectionsWatcher(
      {
        wagmiConfig: mockWagmiConfig,
        siwx: {
          enabled: true,
          isSignedIn: true,
          address: `eip155:1:${MATCHING_ADDRESS}`,
        },
      },
      {
        activeConnection: {
          connectorType: `${OrbitAdapter.EVM}:metamask` as ConnectorType,
          address: MATCHING_ADDRESS,
          chainId: 1,
          rpcURL: 'https://rpc',
          isContractAddress: false,
          isConnected: true,
        },
        disconnect,
        connectionError: undefined,
        updateActiveConnection,
      },
    );

    changeHandler!(metaMaskOnly(MATCHING_ADDRESS), metaMaskOnly(OLD_ADDRESS));
    expect(disconnect).not.toHaveBeenCalled();
  });

  it.each([
    ['eip155:1', 1, false],
    ['1', 1, false],
    ['eip155:8453', 1, true],
    ['eip155:11', 1, true],
  ])('compares the session chain %s with the connected chain %s', (sessionChainId, chainId, disconnects) => {
    let changeHandler: ((connections: any[], prevConnections: any[]) => void) | undefined;
    vi.mocked(wagmiCore.watchConnections).mockImplementation((_config, options) => {
      changeHandler = options.onChange as any;
      return () => {};
    });
    vi.mocked(wagmiCore.getConnection).mockReturnValue({
      address: MATCHING_ADDRESS,
      chainId,
      isConnected: true,
      connector: { name: 'MetaMask' } as any,
    } as any);
    const disconnect = vi.fn();

    createEVMConnectionsWatcher(
      {
        wagmiConfig: mockWagmiConfig,
        siwx: { enabled: true, isSignedIn: true, address: `eip155:1:${MATCHING_ADDRESS}`, chainId: sessionChainId },
      },
      {
        activeConnection: {
          connectorType: `${OrbitAdapter.EVM}:metamask` as ConnectorType,
          address: MATCHING_ADDRESS,
          chainId,
          rpcURL: 'https://rpc',
          isContractAddress: false,
          isConnected: true,
        },
        disconnect,
        connectionError: undefined,
        updateActiveConnection: vi.fn(),
      },
    );
    changeHandler!(metaMaskOnly(MATCHING_ADDRESS), metaMaskOnly(OLD_ADDRESS));

    expect(disconnect).toHaveBeenCalledTimes(disconnects ? 1 : 0);
  });

  it('does not disconnect when SIWX is disabled', () => {
    let changeHandler: ((connections: any[], prevConnections: any[]) => void) | undefined;

    vi.mocked(wagmiCore.watchConnections).mockImplementation((_config, options) => {
      changeHandler = options.onChange as any;
      return () => {};
    });

    vi.mocked(wagmiCore.getConnection).mockReturnValue({
      address: NEW_ADDRESS,
      chainId: 1,
      isConnected: true,
      connector: { name: 'MetaMask' } as any,
    } as any);

    const disconnect = vi.fn();
    const updateActiveConnection = vi.fn();

    createEVMConnectionsWatcher(
      {
        wagmiConfig: mockWagmiConfig,
        siwx: {
          enabled: false,
        },
      },
      {
        activeConnection: {
          connectorType: `${OrbitAdapter.EVM}:metamask` as ConnectorType,
          address: OLD_ADDRESS,
          chainId: 1,
          rpcURL: 'https://rpc',
          isContractAddress: false,
          isConnected: true,
        },
        disconnect,
        connectionError: undefined,
        updateActiveConnection,
      },
    );

    changeHandler!(metaMaskOnly(NEW_ADDRESS), metaMaskOnly(OLD_ADDRESS));
    expect(disconnect).not.toHaveBeenCalled();
  });

  it('reads the current store state on every wagmi event when getState is passed', () => {
    let changeHandler: ((connections: any[], prevConnections: any[]) => void) | undefined;
    vi.mocked(wagmiCore.watchConnections).mockImplementation((_config, options) => {
      changeHandler = options.onChange as any;
      return () => {};
    });
    vi.mocked(wagmiCore.getConnection).mockReturnValue({
      address: '0xabc',
      chainId: 10,
      isConnected: true,
      connector: { name: 'MetaMask' } as any,
    } as any);

    const state: { activeConnection?: any; connectionError?: string } = { activeConnection: undefined };
    const disconnect = vi.fn();
    const updateActiveConnection = vi.fn();

    createEVMConnectionsWatcher(
      { wagmiConfig: mockWagmiConfig },
      { disconnect, updateActiveConnection, getState: () => state },
    );

    // The store connects a wallet after the watcher was created
    state.activeConnection = { connectorType: `${OrbitAdapter.EVM}:metamask` as ConnectorType, address: '0xabc' };
    changeHandler?.([], []);
    expect(disconnect).toHaveBeenCalledWith(`${OrbitAdapter.EVM}:metamask`);

    // A connection error set later stops the sync
    state.connectionError = 'User rejected';
    changeHandler?.(metaMaskOnly('0xabc'), metaMaskOnly(OLD_ADDRESS));
    expect(updateActiveConnection).not.toHaveBeenCalled();

    state.connectionError = undefined;
    changeHandler?.(metaMaskOnly('0xabc'), metaMaskOnly(OLD_ADDRESS));
    expect(updateActiveConnection).toHaveBeenCalledWith(expect.objectContaining({ chainId: 10, address: '0xabc' }));
  });

  it('pins the specific connector inside signMessage on initial sync and watchConnections updates', async () => {
    let changeHandler: ((connections: any[], prevConnections: any[]) => void) | undefined;
    vi.mocked(wagmiCore.watchConnections).mockImplementation((_config, options) => {
      changeHandler = options.onChange as any;
      return () => {};
    });

    const metaMaskConnector = { name: 'MetaMask', uid: 'mm-uid' } as any;
    const rabbyConnector = { name: 'Rabby Wallet', uid: 'rabby-uid' } as any;

    vi.mocked(wagmiCore.getConnection).mockReturnValue({
      address: MATCHING_ADDRESS,
      chainId: 1,
      isConnected: true,
      connector: metaMaskConnector,
    } as any);
    vi.mocked(wagmiCore.signMessage).mockResolvedValue('0xsig');

    const updateActiveConnection = vi.fn();

    createEVMConnectionsWatcher(
      { wagmiConfig: mockWagmiConfig },
      {
        activeConnection: {
          connectorType: `${OrbitAdapter.EVM}:metamask` as ConnectorType,
          address: MATCHING_ADDRESS,
          chainId: 1,
          rpcURL: 'https://rpc',
          isContractAddress: false,
          isConnected: true,
          connector: metaMaskConnector,
        },
        disconnect: vi.fn(),
        updateActiveConnection,
      },
    );

    // Verify initial sync binds the connector
    expect(updateActiveConnection).toHaveBeenCalledTimes(1);
    const initialSign = updateActiveConnection.mock.calls[0][0].signMessage;
    await initialSign('hello initial');
    expect(wagmiCore.signMessage).toHaveBeenLastCalledWith(mockWagmiConfig, {
      message: 'hello initial',
      connector: metaMaskConnector,
    });

    // Verify watchConnections change handler also binds the connector
    vi.mocked(wagmiCore.getConnection).mockReturnValue({
      address: NEW_ADDRESS,
      chainId: 10,
      isConnected: true,
      connector: rabbyConnector,
    } as any);

    changeHandler?.([{ accounts: [NEW_ADDRESS], connector: rabbyConnector }], []);
    expect(updateActiveConnection).toHaveBeenCalledTimes(2);
    const updatedSign = updateActiveConnection.mock.calls[1][0].signMessage;
    await updatedSign('hello updated');
    expect(wagmiCore.signMessage).toHaveBeenLastCalledWith(mockWagmiConfig, {
      message: 'hello updated',
      connector: rabbyConnector,
    });
  });

  it('does not disconnect a non-EVM active connection on SIWX rejection', () => {
    const disconnect = vi.fn();

    createEVMConnectionsWatcher(
      {
        wagmiConfig: mockWagmiConfig,
        siwx: {
          enabled: true,
          isSignedIn: false,
          isRejected: true,
        },
      },
      {
        activeConnection: {
          connectorType: `${OrbitAdapter.SOLANA}:phantom` as ConnectorType,
          address: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
          chainId: 'mainnet' as unknown as number,
          rpcURL: 'https://api.mainnet-beta.solana.com',
          isContractAddress: false,
          isConnected: true,
        },
        disconnect,
        updateActiveConnection: vi.fn(),
      },
    );

    expect(disconnect).not.toHaveBeenCalled();
  });

  it('reconciles mismatched SIWX address and chain immediately on watcher start', () => {
    vi.mocked(wagmiCore.getConnection).mockReturnValue({
      address: NEW_ADDRESS,
      chainId: 10,
      isConnected: true,
      connector: { name: 'MetaMask' } as any,
    } as any);

    const disconnectOnAddress = vi.fn();
    const updateOnAddress = vi.fn();
    createEVMConnectionsWatcher(
      {
        wagmiConfig: mockWagmiConfig,
        siwx: {
          enabled: true,
          isSignedIn: true,
          address: `eip155:10:${OLD_ADDRESS}`,
          chainId: 'eip155:10',
        },
      },
      {
        activeConnection: {
          connectorType: `${OrbitAdapter.EVM}:metamask` as ConnectorType,
          address: NEW_ADDRESS,
          chainId: 10,
          rpcURL: 'https://rpc',
          isContractAddress: false,
          isConnected: true,
        },
        disconnect: disconnectOnAddress,
        updateActiveConnection: updateOnAddress,
      },
    );

    expect(disconnectOnAddress).toHaveBeenCalledExactlyOnceWith(`${OrbitAdapter.EVM}:metamask`);
    expect(updateOnAddress).not.toHaveBeenCalled();

    const disconnectOnChain = vi.fn();
    createEVMConnectionsWatcher(
      {
        wagmiConfig: mockWagmiConfig,
        siwx: {
          enabled: true,
          isSignedIn: true,
          address: `eip155:1:${NEW_ADDRESS}`,
          chainId: 'eip155:1',
        },
      },
      {
        activeConnection: {
          connectorType: `${OrbitAdapter.EVM}:metamask` as ConnectorType,
          address: NEW_ADDRESS,
          chainId: 10,
          rpcURL: 'https://rpc',
          isContractAddress: false,
          isConnected: true,
        },
        disconnect: disconnectOnChain,
        updateActiveConnection: vi.fn(),
      },
    );

    expect(disconnectOnChain).toHaveBeenCalledExactlyOnceWith(`${OrbitAdapter.EVM}:metamask`);
  });

  it('still disconnects on SIWX mismatch even when connectionError is set', () => {
    let changeHandler: ((connections: any[], prevConnections: any[]) => void) | undefined;
    vi.mocked(wagmiCore.watchConnections).mockImplementation((_config, options) => {
      changeHandler = options.onChange as any;
      return () => {};
    });

    // Matching at startup, then wallet switches while connectionError is set
    vi.mocked(wagmiCore.getConnection).mockReturnValue({
      address: OLD_ADDRESS,
      chainId: 1,
      isConnected: true,
      connector: { name: 'MetaMask' } as any,
    } as any);

    const disconnect = vi.fn();
    const state = {
      activeConnection: {
        connectorType: `${OrbitAdapter.EVM}:metamask` as ConnectorType,
        address: OLD_ADDRESS,
        chainId: 1,
        rpcURL: 'https://rpc',
        isContractAddress: false,
        isConnected: true,
      },
      connectionError: 'Previous error' as string | undefined,
    };

    createEVMConnectionsWatcher(
      {
        wagmiConfig: mockWagmiConfig,
        siwx: {
          enabled: true,
          isSignedIn: true,
          address: `eip155:1:${OLD_ADDRESS}`,
          chainId: 'eip155:1',
        },
      },
      {
        disconnect,
        updateActiveConnection: vi.fn(),
        getState: () => state,
      },
    );

    vi.mocked(wagmiCore.getConnection).mockReturnValue({
      address: NEW_ADDRESS,
      chainId: 1,
      isConnected: true,
      connector: { name: 'MetaMask' } as any,
    } as any);

    changeHandler?.(metaMaskOnly(NEW_ADDRESS), metaMaskOnly(OLD_ADDRESS));
    expect(disconnect).toHaveBeenCalledExactlyOnceWith(`${OrbitAdapter.EVM}:metamask`);
  });

  it('does not disconnect on SIWX mismatch when siwx.enabled is false even if isSignedIn is true', () => {
    let changeHandler: ((connections: any[], prevConnections: any[]) => void) | undefined;
    vi.mocked(wagmiCore.watchConnections).mockImplementation((_config, options) => {
      changeHandler = options.onChange as any;
      return () => {};
    });

    vi.mocked(wagmiCore.getConnection).mockReturnValue({
      address: NEW_ADDRESS,
      chainId: 10,
      isConnected: true,
      connector: { name: 'MetaMask' } as any,
    } as any);

    const disconnect = vi.fn();
    createEVMConnectionsWatcher(
      {
        wagmiConfig: mockWagmiConfig,
        siwx: {
          enabled: false,
          isSignedIn: true,
          address: `eip155:1:${OLD_ADDRESS}`,
          chainId: 'eip155:1',
        },
      },
      {
        activeConnection: {
          connectorType: `${OrbitAdapter.EVM}:metamask` as ConnectorType,
          address: OLD_ADDRESS,
          chainId: 1,
          rpcURL: 'https://rpc',
          isContractAddress: false,
          isConnected: true,
        },
        disconnect,
        updateActiveConnection: vi.fn(),
      },
    );

    changeHandler?.(metaMaskOnly(NEW_ADDRESS), metaMaskOnly(OLD_ADDRESS));
    expect(disconnect).not.toHaveBeenCalled();
  });

  it('matches activeConnection against wagmiConfig.state.connections on startup instead of hijacking from another EVM wallet', async () => {
    const metaMaskConnector = { name: 'MetaMask', uid: 'mm-uid' } as any;
    const rabbyConnector = { name: 'Rabby Wallet', uid: 'rabby-uid' } as any;

    const multiWalletConfig = {
      state: {
        current: rabbyConnector.uid,
        connections: new Map([
          [metaMaskConnector.uid, { connector: metaMaskConnector, accounts: [OLD_ADDRESS], chainId: 1 }],
          [rabbyConnector.uid, { connector: rabbyConnector, accounts: [NEW_ADDRESS], chainId: 8453 }],
        ]),
      },
    } as unknown as Config;

    // Global wagmi active connection points to Rabby while Satellite's activeConnection is MetaMask
    vi.mocked(wagmiCore.getConnection).mockReturnValue({
      address: NEW_ADDRESS,
      chainId: 8453,
      isConnected: true,
      connector: rabbyConnector,
    } as any);
    vi.mocked(wagmiCore.signMessage).mockResolvedValue('0xsig-mm');

    const disconnect = vi.fn();
    const updateActiveConnection = vi.fn();

    createEVMConnectionsWatcher(
      {
        wagmiConfig: multiWalletConfig,
        siwx: {
          enabled: true,
          isSignedIn: true,
          address: `eip155:1:${OLD_ADDRESS}`,
          chainId: 'eip155:1',
        },
      },
      {
        activeConnection: {
          connectorType: `${OrbitAdapter.EVM}:metamask` as ConnectorType,
          address: OLD_ADDRESS,
          chainId: 1,
          rpcURL: 'https://rpc',
          isContractAddress: false,
          isConnected: true,
          connector: metaMaskConnector,
        },
        disconnect,
        updateActiveConnection,
      },
    );

    expect(disconnect).not.toHaveBeenCalled();
    expect(updateActiveConnection).toHaveBeenCalledTimes(1);
    const patch = updateActiveConnection.mock.calls[0][0];
    expect(patch.connectorType).toBe(`${OrbitAdapter.EVM}:metamask`);
    expect(patch.connector).toBe(metaMaskConnector);

    await patch.signMessage('auth challenge');
    expect(wagmiCore.signMessage).toHaveBeenCalledWith(multiWalletConfig, {
      message: 'auth challenge',
      connector: metaMaskConnector,
    });
  });

  it('skips startup signMessage sync when wagmi only has a different EVM connector connected', () => {
    const metaMaskConnector = { name: 'MetaMask', uid: 'mm-uid' } as any;
    const rabbyConnector = { name: 'Rabby Wallet', uid: 'rabby-uid' } as any;

    const rabbyOnlyConfig = {
      state: {
        current: rabbyConnector.uid,
        connections: new Map([
          [rabbyConnector.uid, { connector: rabbyConnector, accounts: [NEW_ADDRESS], chainId: 8453 }],
        ]),
      },
    } as unknown as Config;

    vi.mocked(wagmiCore.getConnection).mockReturnValue({
      address: NEW_ADDRESS,
      chainId: 8453,
      isConnected: true,
      connector: rabbyConnector,
    } as any);

    const disconnect = vi.fn();
    const updateActiveConnection = vi.fn();

    createEVMConnectionsWatcher(
      {
        wagmiConfig: rabbyOnlyConfig,
        siwx: {
          enabled: true,
          isSignedIn: true,
          address: `eip155:1:${OLD_ADDRESS}`,
          chainId: 'eip155:1',
        },
      },
      {
        activeConnection: {
          connectorType: `${OrbitAdapter.EVM}:metamask` as ConnectorType,
          address: OLD_ADDRESS,
          chainId: 1,
          rpcURL: 'https://rpc',
          isContractAddress: false,
          isConnected: true,
          connector: metaMaskConnector,
        },
        disconnect,
        updateActiveConnection,
      },
    );

    expect(disconnect).not.toHaveBeenCalled();
    expect(updateActiveConnection).not.toHaveBeenCalled();
  });

  // Two wallets on the real wagmi are in `walletLeaves.test.ts`
  describe('when a wallet leaves the list', () => {
    const METAMASK = `${OrbitAdapter.EVM}:metamask` as ConnectorType;
    const RABBY = `${OrbitAdapter.EVM}:rabby` as ConnectorType;
    const PHANTOM = `${OrbitAdapter.SOLANA}:phantom` as ConnectorType;
    const rabby = { accounts: [NEW_ADDRESS], chainId: 1, connector: { uid: 'rabby-uid', name: 'Rabby' } };

    /** Reports one change to a watcher over this state of the store. */
    const report = (
      connections: unknown[],
      previous: unknown[],
      state: { activeConnection?: unknown; connections?: object },
      siwx?: SatelliteSiwxState,
    ) => {
      vi.mocked(wagmiCore.getConnection).mockReturnValue({ ...rabby, address: NEW_ADDRESS, isConnected: true } as any);
      const disconnect = vi.fn();
      const updateActiveConnection = vi.fn();
      createEVMConnectionsWatcher(
        { wagmiConfig: mockWagmiConfig, siwx },
        { disconnect, updateActiveConnection, getState: () => state as any },
      );
      disconnect.mockClear();
      updateActiveConnection.mockClear();
      vi.mocked(wagmiCore.watchConnections)
        .mock.calls.at(-1)![1]
        .onChange(connections as any, previous as any);
      return { disconnect, updateActiveConnection };
    };

    it('disconnects it too while a wallet of another chain family is the active one', () => {
      const phantom = { connectorType: PHANTOM, address: 'phantom' };
      const state = { activeConnection: phantom, connections: { [METAMASK]: {}, [PHANTOM]: phantom } };

      const { disconnect, updateActiveConnection } = report([], metaMaskOnly(OLD_ADDRESS), state);

      expect(disconnect).toHaveBeenCalledExactlyOnceWith(METAMASK);
      expect(updateActiveConnection).not.toHaveBeenCalled();
    });

    it('leaves the store alone when the store does not have it, as a wallet that other code connected', () => {
      const active = { connectorType: RABBY, address: NEW_ADDRESS };
      const state = { activeConnection: active, connections: { [RABBY]: active } };

      const { disconnect } = report([rabby], [rabby, ...metaMaskOnly(OLD_ADDRESS)], state);

      expect(disconnect).not.toHaveBeenCalled();
    });

    it('keeps it while another connector of the same wallet stays: the store has one entry for both', () => {
      const active = { connectorType: METAMASK, address: OLD_ADDRESS };
      const state = { activeConnection: active, connections: { [METAMASK]: active } };
      const second = { accounts: [OLD_ADDRESS], chainId: 1, connector: { uid: 'another-uid', name: 'MetaMask' } };

      const { disconnect } = report([second], [...metaMaskOnly(OLD_ADDRESS), second], state);

      expect(disconnect).not.toHaveBeenCalled();
    });

    it('gives the fields of the wallet that takes over to the store, also with a session of the one that left', () => {
      const active = { connectorType: METAMASK, address: OLD_ADDRESS, chainId: 1 };
      const state = { activeConnection: active, connections: { [METAMASK]: active, [RABBY]: {} } };
      const session = { enabled: true, isSignedIn: true, address: `eip155:1:${OLD_ADDRESS}` };

      const { disconnect, updateActiveConnection } = report(
        [rabby],
        [...metaMaskOnly(OLD_ADDRESS), rabby],
        state,
        session,
      );

      expect(disconnect).toHaveBeenCalledExactlyOnceWith(METAMASK);
      expect(updateActiveConnection).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ connectorType: RABBY, address: NEW_ADDRESS }),
      );
    });
  });
});
