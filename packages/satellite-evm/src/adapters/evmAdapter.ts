import { ConnectorType, getConnectorTypeFromName, joinUrlPath, OrbitAdapter } from '@tuwaio/orbit-core';
import { checkAndSwitchChain, getAddress, getAvatar, getName } from '@tuwaio/orbit-evm';
import { SatelliteAdapter } from '@tuwaio/satellite-core';
import {
  Config,
  connect,
  disconnect,
  getBalance,
  getChains,
  getConnection,
  getConnectors,
  signMessage,
  switchChain,
  switchConnection,
  watchConnectors as watchWagmiConnectors,
} from '@wagmi/core';
import { Address, formatUnits, zeroAddress } from 'viem';
import { Chain, mainnet } from 'viem/chains';

import { ConnectorEVM, EVMConnection } from '../types';
import { checkIsWalletAddressContract } from '../utils/checkIsWalletAddressContract';
import { checksummed } from '../utils/checksummed';

function isSwitchNetworkRejection(error: unknown): boolean {
  const seen = new Set<unknown>();
  let current: unknown = error;
  while (current !== null && current !== undefined && !seen.has(current)) {
    seen.add(current);
    if (typeof current === 'object') {
      const candidate = current as { code?: unknown; name?: unknown; message?: unknown; cause?: unknown };
      if (candidate.code === 4001 || candidate.name === 'UserRejectedRequestError') return true;
      if (typeof candidate.message === 'string' && /user rejected|rejected the request/i.test(candidate.message)) {
        return true;
      }
      current = candidate.cause;
      continue;
    }
    break;
  }
  return false;
}

/** Options of {@link satelliteEVMAdapter}: the lookups to third parties it may make, each off by default. */
export interface SatelliteEVMAdapterOptions {
  /**
   * Let `getAvatar` look the avatar of an ENS name up (`getAvatar` of `@tuwaio/orbit-evm` with `ensAvatar`): viem
   * reads its record over the mainnet RPC, then fetches what the record points to from any host it names, and whoever
   * shows the image loads it from the host of its URL. Off by default, and then `getAvatar` returns `null`.
   */
  ensAvatar?: boolean;
}

/**
 * Creates the EVM adapter for the Satellite Connect store (`createSatelliteConnectStore` from `@tuwaio/satellite-core`
 * or `SatelliteConnectProvider` from `@tuwaio/satellite-react`). It implements `SatelliteAdapter` with `@wagmi/core`:
 * - `getConnectors` returns the connectors of `config`. A connector matches a `connectorType` such as `"evm:metamask"`
 *   through `formatConnectorName` from `@tuwaio/orbit-core` (for example, the `Safe` connector is `"evm:safe"`).
 * - `watchConnectors` calls `onChange` (with no arguments) on every change of the connectors of `config`, through
 *   wagmi's `watchConnectors`: when wagmi adds the installed EIP-6963 wallets while a config created with `ssr: true`
 *   is hydrated, when a wallet announces itself later, and when other code changes the connectors. It subscribes to the
 *   connectors store of `config` until the returned function is called.
 * - `connect` runs wagmi's `connect` with the requested chain and returns an {@link EVMConnection}: the account by
 *   EIP-55 (the zero address if wagmi reports none), the chain (`1` if unknown), the first default RPC URL of the chain, the
 *   connector icon and a `signMessage` that signs with wagmi's `signMessage`. An injected wallet shows its connect
 *   prompt (wagmi requests `wallet_requestPermissions`, then `eth_requestAccounts`). A wallet that wagmi already holds
 *   in this page (an earlier store on the same config connected it, or `WagmiProvider` restored it) is taken over
 *   without a request: it becomes wagmi's current connection, and wagmi's `switchChain` asks it to move to the
 *   requested chain (when it declines, the connection stays on its chain).
 * - `reconnect` restores a wallet without a prompt, for `initializeAutoConnect`: a wallet that wagmi already holds in
 *   this page is taken over as by `connect`; otherwise, when the connector reports authorized accounts
 *   (`eth_accounts` for injected wallets), wagmi's `connect` runs with `isReconnecting`, so the connector reads those
 *   accounts instead of asking for them. It resolves to `undefined` when the wallet reports no accounts (locked, or the
 *   site was disconnected in the wallet). When the wallet is on another chain than the requested one, wagmi's
 *   `switchChain` asks it to switch; when it declines, the connection stays on its chain.
 * - `getLiveConnections` lists, as {@link EVMConnection} objects, the live wagmi connections that this adapter object
 *   opened or took over (with `connect` or `reconnect`) and has not disconnected. The record of their connectors lives
 *   in memory, in the adapter object. Connections that other code opened or restored on the same config (for example
 *   `WagmiProvider`, or a store with another adapter object) are not listed.
 * - `disconnect` disconnects the given connection with wagmi's `disconnect`. Without a connection (or with one that is
 *   not connected), it disconnects only the live connections of `getLiveConnections` (of that connection's connector
 *   type), never a connector without a connection or a connection opened by other code: wagmi's injected connector
 *   sends `wallet_revokePermissions` on every disconnect, and wallets such as MetaMask revoke the site's permission for
 *   every tab of the origin. Two stores on one wagmi config with their own adapter objects do not close each other's
 *   wallets this way (a wallet both of them connected is still one wagmi connection).
 * - `checkAndSwitchNetwork` asks the wallet to switch chains with `checkAndSwitchChain` from `@tuwaio/orbit-evm`.
 * - `getBalance` reads the native balance through the wagmi transports and formats it with the chain's decimals.
 * - `getExplorerUrl(url?, chainId?)` joins `url` to the block explorer of `chainId` (looked up in `chains`, then in
 *   `config`), or of the connected chain when `chainId` is omitted. It returns `undefined` when the chain has no
 *   explorer.
 * - `getName`, `getAvatar` and `getAddress` resolve ENS names on Ethereum Mainnet with `@tuwaio/orbit-evm`, which
 *   caches the results in memory. `getAvatar` looks an avatar up only with `ensAvatar` (its record can point at any
 *   host) and otherwise returns `null`.
 * - `checkIsContractAddress` is {@link checkIsWalletAddressContract}; `getSafeConnectorChainId` returns the chain of
 *   the `Safe` connector; `switchConnection` runs wagmi's `switchConnection`.
 *
 * @param config - The wagmi config of the app.
 * @param chains - The app chains. ENS lookups use the Ethereum Mainnet entry of this list (its default RPC URL), or
 * viem's `mainnet` when it is missing.
 * @param options - The lookups to allow: {@link SatelliteEVMAdapterOptions}.
 * @returns The EVM adapter.
 * @throws {Error} `Satellite EVM adapter requires a wagmi config object.` when `config` is missing.
 *
 * @example
 * ```ts
 * import { satelliteEVMAdapter } from '@tuwaio/satellite-evm';
 * import { createConfig, http, injected } from '@wagmi/core';
 * import { mainnet, sepolia } from 'viem/chains';
 *
 * const chains = [mainnet, sepolia] as const;
 * const wagmiConfig = createConfig({
 *   chains,
 *   connectors: [injected()],
 *   transports: { [mainnet.id]: http(), [sepolia.id]: http() },
 * });
 *
 * export const evmAdapter = satelliteEVMAdapter(wagmiConfig, chains);
 * ```
 */
export function satelliteEVMAdapter(
  config: Config,
  chains: readonly [Chain, ...Chain[]],
  options: SatelliteEVMAdapterOptions = {},
): SatelliteAdapter<ConnectorEVM, EVMConnection> {
  const ensAvatar = options.ensAvatar === true;
  if (!config) throw new Error('Satellite EVM adapter requires a wagmi config object.');

  const connectorTypeOf = (connector: ConnectorEVM) => getConnectorTypeFromName(OrbitAdapter.EVM, connector.name);

  const findConnector = (connectorType: string) =>
    getConnectors(config).find((connector) => connectorTypeOf(connector) === connectorType);

  // The connectors whose wagmi connection this adapter opened or took over and has not disconnected, by `uid`. wagmi can
  // hold connections that other code opened or restored (`WagmiProvider` restores the wallets of its storage, another
  // store may share the config): those are never disconnected here, because wagmi's injected connector sends
  // `wallet_revokePermissions` on every disconnect, which MetaMask applies to every tab of the origin
  const ownConnectorUids = new Set<string>();

  // The live wagmi connections this adapter opened. `config.state` rather than `getConnections`, which returns its
  // previous result (possibly of another config) while a config reconnects
  const getOwnWagmiConnections = () =>
    [...config.state.connections.values()].filter(({ connector }) => ownConnectorUids.has(connector.uid));

  // The current wagmi connection of `connector` as a Satellite connection
  const currentConnection = (connectorType: ConnectorType, connector: ConnectorEVM): EVMConnection => {
    // Prefer this connector's own entry in config.state.connections over global getConnection(config)
    // so a concurrent wallet switch cannot mix another connector's address or chainId into this record.
    const ownConnection = connector.uid ? config.state?.connections?.get(connector.uid) : undefined;
    if (ownConnection) {
      const rpcURL =
        chains.find(({ id }) => id === ownConnection.chainId)?.rpcUrls?.default?.http?.[0] ??
        getChains(config)?.find(({ id }) => id === ownConnection.chainId)?.rpcUrls?.default?.http?.[0] ??
        mainnet.rpcUrls.default.http[0];
      return {
        connectorType,
        address: checksummed(ownConnection.accounts[0]) ?? zeroAddress,
        chainId: ownConnection.chainId ?? mainnet.id,
        rpcURL,
        isConnected: true,
        isContractAddress: false,
        icon: connector?.icon?.trim(),
        connector,
        // Of this connector, not wagmi's current one: another wallet that answers while this one is asked to sign changes that
        signMessage: (message: string) => signMessage(config, { message, connector }),
      };
    }

    const account = getConnection(config);
    const matchesConnector = !account?.connector?.uid || !connector.uid || account.connector.uid === connector.uid;
    return {
      connectorType,
      address: checksummed(matchesConnector ? account?.address : undefined) ?? zeroAddress,
      chainId: (matchesConnector ? account?.chainId : undefined) ?? mainnet.id,
      rpcURL:
        (matchesConnector ? account?.chain?.rpcUrls.default.http[0] : undefined) ?? mainnet.rpcUrls.default.http[0],
      isConnected: matchesConnector ? Boolean(account?.isConnected) : false,
      isContractAddress: false,
      icon: connector?.icon?.trim(),
      connector,
      // Of this connector, not wagmi's current one: another wallet that answers while this one is asked to sign changes that
      signMessage: (message: string) => signMessage(config, { message, connector }),
    };
  };

  // Takes over the wagmi connection of `connector` that this page already holds: makes it wagmi's current connection and
  // asks the wallet to move to `chainId`; when the wallet declines, the connection stays on its chain
  const takeOverConnection = async (
    connectorType: ConnectorType,
    connector: ConnectorEVM,
    chainId: number | string,
  ) => {
    if (config.state.current !== connector.uid) await switchConnection(config, { connector });
    const ownChainId = config.state?.connections?.get(connector.uid)?.chainId ?? getConnection(config).chainId;
    if (Number(chainId) && ownChainId !== Number(chainId)) {
      await switchChain(config, { chainId: Number(chainId), connector }).catch(() => undefined);
    }
    ownConnectorUids.add(connector.uid);
    return currentConnection(connectorType, connector);
  };

  return {
    /** Identifies this adapter as EVM-compatible */
    key: OrbitAdapter.EVM,

    /**
     * Connects to an EVM connector
     * @returns Connected connector information
     * @throws Error if connector not found or connection fails
     */
    connect: async ({ connectorType, chainId }) => {
      const connector = findConnector(connectorType);
      if (!connector) throw new Error('Cannot find connector with this wallet type');

      try {
        // A wallet that wagmi already holds in this page (an earlier store or `WagmiProvider` connected it): wagmi's
        // `connect` would ask the wallet again, or throw when it is wagmi's current connection
        if (config.state.connections.has(connector.uid)) {
          return await takeOverConnection(connectorType, connector, chainId);
        }
        await connect(config, { connector, chainId: chainId as number });
        ownConnectorUids.add(connector.uid);
        return currentConnection(connectorType, connector);
      } catch (e) {
        throw new Error(e instanceof Error ? e.message : String(e), { cause: e });
      }
    },

    reconnect: async ({ connectorType, chainId }) => {
      const connector = findConnector(connectorType);
      if (!connector) throw new Error('Cannot find connector with this wallet type');

      try {
        // A wallet that wagmi already holds in this page (for example `WagmiProvider` restored it) needs no request
        if (!config.state.connections.has(connector.uid)) {
          // Only a wallet that still authorizes the app: `eth_accounts` of an injected wallet never prompts
          const accounts = await connector.getAccounts().catch(() => []);
          if (accounts.length === 0) return undefined;
          // `isReconnecting` makes the connector read the authorized accounts instead of asking for them
          // (`wallet_requestPermissions`, `eth_requestAccounts`), as wagmi's `reconnect` does. wagmi's `connect`
          // passes it to the connector; `reconnect` is not used because it skips its work while any config
          // reconnects and resets the connections of the config when the wallet does not connect
          const parameters = { connector, isReconnecting: true };
          // Another restore may have connected it while the accounts were read
          if (!config.state.connections.has(connector.uid)) await connect(config, parameters);
        }
        // Back to the chain of the saved connection
        return await takeOverConnection(connectorType, connector, chainId);
      } catch (e) {
        throw new Error(e instanceof Error ? e.message : String(e), { cause: e });
      }
    },

    getLiveConnections: async () =>
      getOwnWagmiConnections().map(({ connector, accounts, chainId }) => {
        const chain = getChains(config).find(({ id }) => id === chainId);
        return {
          connectorType: connectorTypeOf(connector),
          address: checksummed(accounts[0]) ?? zeroAddress,
          chainId,
          rpcURL: chain?.rpcUrls.default.http[0] ?? mainnet.rpcUrls.default.http[0],
          isConnected: true,
          isContractAddress: false,
          icon: connector.icon?.trim(),
          connector,
          signMessage: (message: string) => signMessage(config, { message, connector }),
        };
      }),

    /**
     * Disconnects the given connection, or the live wagmi connections this adapter opened (never a connector without a
     * connection or a connection opened by other code: wagmi asks it to revoke the site's permission, which MetaMask
     * applies to every tab of the origin)
     */
    disconnect: async (activeWallet) => {
      if (activeWallet && activeWallet.isConnected) {
        const { connector } = activeWallet as EVMConnection;
        await disconnect(config, { connector });
        if (connector) ownConnectorUids.delete(connector.uid);
        return;
      }
      const connections = getOwnWagmiConnections().filter(
        ({ connector }) => !activeWallet || connectorTypeOf(connector) === activeWallet.connectorType,
      );
      for (const { connector } of connections) {
        ownConnectorUids.delete(connector.uid);
        try {
          await disconnect(config, { connector });
        } catch {
          // The other connections are disconnected anyway
        }
      }
    },

    /**
     * Retrieves available EVM connectors
     * @returns Object containing adapter type and list of available connectors
     */
    getConnectors: () => {
      const connectors = getConnectors(config);
      return {
        adapter: OrbitAdapter.EVM,
        connectors: connectors.map((connector) => {
          return connector;
        }) as ConnectorEVM[],
      };
    },

    /**
     * Calls `onChange` whenever the connectors of the config change (wagmi `watchConnectors`)
     */
    watchConnectors: (onChange) => watchWagmiConnectors(config, { onChange: () => onChange() }),

    /**
     * Switches the connected connector to specified network
     * @param chainId - Target chain ID to switch to
     * @param currentChainId - Current chain ID of the target connection, if known
     * @param updateActiveWallet - Optional store patch callback
     * @param connectorType - Specific EVM connector to switch instead of wagmi's global active connector
     */
    checkAndSwitchNetwork: async (chainId, currentChainId, updateActiveWallet, connectorType) => {
      const targetChainId = Number(chainId);
      if (!connectorType) {
        await checkAndSwitchChain(targetChainId, config);
        return;
      }

      const connector = findConnector(connectorType);
      if (!connector) {
        throw new Error(`Cannot find connector with type: ${connectorType}`);
      }

      // Resolve the target connector's own chain rather than wagmi's global active connection
      // so multi-wallet network switches always act on the requested connector.
      const ownConnection = connector.uid ? config.state?.connections?.get(connector.uid) : undefined;
      const globalConnection = getConnection(config);
      const globalMatchesConnector =
        Boolean(globalConnection?.connector) &&
        (connector.uid && globalConnection.connector?.uid
          ? globalConnection.connector.uid === connector.uid
          : globalConnection.connector === connector ||
            (Boolean(globalConnection.connector?.name) &&
              connectorTypeOf(globalConnection.connector as ConnectorEVM) === connectorType));
      const activeChainId =
        ownConnection?.chainId ??
        (globalMatchesConnector ? globalConnection.chainId : undefined) ??
        (currentChainId !== undefined ? Number(currentChainId) : undefined);

      if (activeChainId === targetChainId) {
        return;
      }

      try {
        const switched = await switchChain(config, { chainId: targetChainId, connector });
        if (updateActiveWallet) {
          const resolvedChainId = switched?.id ?? targetChainId;
          const resolvedChain =
            switched ??
            chains.find(({ id }) => id === resolvedChainId) ??
            getChains(config)?.find(({ id }) => id === resolvedChainId);
          const rpcURL = resolvedChain?.rpcUrls?.default?.http?.[0];
          updateActiveWallet({
            connectorType,
            chainId: resolvedChainId,
            ...(rpcURL ? { rpcURL } : {}),
          });
        }
      } catch (error) {
        if (isSwitchNetworkRejection(error)) {
          throw new Error('User rejected the request to switch network.', { cause: error });
        }
        console.error('Failed to switch network:', error);
        throw new Error('An error occurred while switching the network.', { cause: error });
      }
    },

    getBalance: async (address, chainId) => {
      const balance = await getBalance(config, { address: address as Address, chainId: Number(chainId) });
      return {
        value: formatUnits(balance.value, balance.decimals),
        symbol: balance.symbol,
      };
    },

    /**
     * Generates blockchain explorer URLs for the current network
     * @param url - Optional path to append to base explorer URL
     * @returns Complete explorer URL or base explorer URL if no path provided
     */
    getExplorerUrl: (url, chainId) => {
      const chain =
        chainId === undefined
          ? getConnection(config).chain
          : (chains.find((c) => c.id === Number(chainId)) ?? getChains(config).find((c) => c.id === Number(chainId)));
      const baseExplorerLink = chain?.blockExplorers?.default.url;
      if (!baseExplorerLink) return undefined;
      return joinUrlPath(baseExplorerLink, url);
    },

    /**
     * Resolves ENS name for given address
     * @param address - Ethereum address to resolve
     * @returns ENS name if available, null otherwise
     */
    getName: (address: string) => getName(address as `0x${string}`, chains),

    /**
     * Retrieves avatar for ENS name, with `ensAvatar` only
     * @param name - ENS name to get avatar for
     * @returns Avatar URL if available, null otherwise (always without `ensAvatar`)
     */
    getAvatar: (name: string) => getAvatar(name, chains, { ensAvatar }),

    /**
     * Resolves ENS name to address
     * @param name - ENS name to resolve
     * @returns Address if available, null otherwise
     */
    getAddress: (name: string) => getAddress(name, chains),

    /**
     * Checks if given address is a smart contract
     * @param address - Address to check
     * @param chainId - Chain ID on which to perform the check
     * @returns Promise resolving to boolean indicating if address is a contract
     */
    checkIsContractAddress: async ({ address, chainId }) => {
      const chains = getChains(config);
      return await checkIsWalletAddressContract({ config, address, chainId, chains });
    },

    getSafeConnectorChainId: async () => {
      const connectors = getConnectors(config);
      const safeConnector = connectors.find((c) => c.name === 'Safe');
      if (safeConnector) {
        return await safeConnector.getChainId();
      } else {
        return undefined;
      }
    },

    switchConnection: async (connectorType) => {
      const connector = findConnector(connectorType);

      if (!connector) {
        throw new Error(`Cannot find connector with type: ${connectorType}`);
      }

      try {
        await switchConnection(config, { connector });
      } catch (e) {
        throw new Error(
          `Failed to switch to connector ${connectorType}: ${e instanceof Error ? e.message : String(e)}`,
          { cause: e },
        );
      }
    },
  };
}
