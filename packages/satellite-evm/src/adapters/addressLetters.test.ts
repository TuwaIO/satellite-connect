import { createSatelliteConnectStore } from '@tuwaio/satellite-core';
import { createConfig, createConnector, createStorage, http, noopStorage } from '@wagmi/core';
import { getAddress } from 'viem';
import { mainnet } from 'viem/chains';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ConnectorEVM, EVMConnection } from '../types';
import { createEVMConnectionsWatcher } from '../utils/createEVMConnectionsWatcher';
import { satelliteEVMAdapter } from './evmAdapter';

// No RPC requests: the store checks every new connection for contract code
vi.mock('../utils/checkIsWalletAddressContract', () => ({
  checkIsWalletAddressContract: vi.fn().mockResolvedValue(false),
}));

// The connectors of wagmi spell an address by EIP-55. A connector of another author may hand over what its wallet
// answered, and in lower case that is no account a wallet recognizes in the text of a sign-in.
const FIRST = '0x5aaeb6053f3e94c9b9a09f33669435e7ef1beaed';
const SECOND = '0xfb6916095ca1df60bb79ce92ce3ea74c37c5d359';
const connectorType = 'evm:otherwallet';

const setup = (first: string = FIRST) => {
  let accounts = [first as `0x${string}`];
  let choose: (address: string) => void;
  const connector = createConnector(({ emitter }) => {
    choose = (address) => {
      accounts = [address as `0x${string}`];
      emitter.emit('change', { accounts });
    };
    return {
      id: 'other',
      name: 'Other Wallet',
      type: 'other',
      connect: async () => ({ accounts: accounts as never, chainId: 1 }),
      disconnect: async () => {},
      getAccounts: async () => accounts,
      getChainId: async () => 1,
      getProvider: async () => ({}),
      isAuthorized: async () => true,
      onAccountsChanged: () => {},
      onChainChanged: () => {},
      onDisconnect: () => {},
    };
  });
  const config = createConfig({
    chains: [mainnet],
    connectors: [connector],
    transports: { [mainnet.id]: http() },
    storage: createStorage({ storage: noopStorage }),
    multiInjectedProviderDiscovery: false,
  });
  const adapter = satelliteEVMAdapter(config, [mainnet]);
  const store = createSatelliteConnectStore<ConnectorEVM, EVMConnection>({ adapter });
  return { adapter, choose: (address: string) => choose(address), config, store };
};

describe('the letters of an address', () => {
  beforeEach(() => vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {} }));
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    ['connect', 'lower', FIRST],
    ['reconnect', 'lower', FIRST],
    ['connect', 'upper', `0x${FIRST.slice(2).toUpperCase()}`],
  ] as const)('are those of EIP-55 after %s, given in %s case', async (way, _case, given) => {
    const { adapter } = setup(given);

    const connection = await adapter[way]!({ connectorType, chainId: 1 });

    expect(connection?.address).toBe(getAddress(FIRST));
    expect((await adapter.getLiveConnections!()).map(({ address }) => address)).toEqual([getAddress(FIRST)]);
  });

  it('are those of EIP-55 once another account was chosen in the wallet', async () => {
    const { choose, config, store } = setup();
    await store.getState().connect({ connectorType, chainId: 1 });
    expect(store.getState().activeConnection?.address).toBe(getAddress(FIRST));
    const { disconnect, updateActiveConnection } = store.getState();
    const unwatch = createEVMConnectionsWatcher(
      { wagmiConfig: config },
      { disconnect, updateActiveConnection, getState: store.getState },
    );

    choose(SECOND);

    expect(store.getState().activeConnection?.address).toBe(getAddress(SECOND));
    unwatch();
  });

  it.each([
    ['in lower case, before the update', FIRST],
    ['by EIP-55', getAddress(FIRST)],
  ])('end no session that was opened %s', async (_letters, signed) => {
    const { choose, config, store } = setup();
    await store.getState().connect({ connectorType, chainId: 1 });
    const { updateActiveConnection } = store.getState();
    const disconnect = vi.fn(store.getState().disconnect);
    const unwatch = createEVMConnectionsWatcher(
      { wagmiConfig: config, siwx: { isSignedIn: true, address: `eip155:1:${signed}`, chainId: 'eip155:1' } },
      { disconnect, updateActiveConnection, getState: store.getState },
    );
    choose(FIRST);
    expect(disconnect).not.toHaveBeenCalled();

    choose(SECOND);

    expect(disconnect).toHaveBeenCalledExactlyOnceWith(connectorType);
    unwatch();
  });

  it('stay as they came where the wallet gave no address', async () => {
    const { adapter } = setup('');

    expect((await adapter.connect({ connectorType, chainId: 1 })).address).toBe('');
  });
});
