import {
  ConnectorType,
  getAdapterFromConnectorType,
  getConnectorTypeFromName,
  OrbitAdapter,
  parseCaip10AccountId,
  toEvmChainId,
  TuwaErrorState,
} from '@tuwaio/orbit-core';
import type { SatelliteSiwxState } from '@tuwaio/satellite-core';
import { Config, getConnection, signMessage, watchConnections, WatchConnectionsParameters } from '@wagmi/core';

import { EVMConnection } from '../types';

/**
 * Store state and actions used by {@link createEVMConnectionsWatcher}. Pass the store's `disconnect` and
 * `updateActiveConnection` and its `getState`, so the watcher always reads the current state. Instead of `getState`
 * you can pass the current `activeConnection` and `connectionError`; they are then read once, when the watcher is
 * created.
 */
export interface EVMWatcherCallbacks {
  /** The active connection when the watcher is created. Ignored when `getState` is passed. */
  activeConnection?: EVMConnection;
  /**
   * Disconnects a connection; the store's `disconnect`.
   *
   * @param connectorType - The connector to disconnect.
   */
  disconnect: (connectorType: ConnectorType) => void;
  /**
   * The store's `connectionError` when the watcher is created. While it is set, wallet changes are not copied to the
   * store. Ignored when `getState` is passed.
   */
  connectionError?: TuwaErrorState | string;
  /**
   * Merges fields into the active connection; the store's `updateActiveConnection`.
   *
   * @param connection - Fields to merge.
   */
  updateActiveConnection: (connection: Partial<EVMConnection>) => void;
  /**
   * Returns the current store state, for example the store's `getState`. The watcher calls it when it starts and on
   * every wagmi event, so it does not have to be recreated when the active connection or the error changes.
   *
   * @returns The current `activeConnection`, `connectionError` and `connections`.
   */
  getState?: () => {
    /** The active connection. */
    activeConnection?: EVMConnection;
    /** The connection error. */
    connectionError?: TuwaErrorState | string;
    /**
     * The connected wallets by connector type. With them the watcher also disconnects a wallet that has left while it was
     * not the active one.
     */
    connections?: Partial<Record<ConnectorType, unknown>>;
  };
}

/**
 * Configuration of {@link createEVMConnectionsWatcher}.
 */
export interface EVMWatcherConfig {
  /** The wagmi config used by the EVM adapter. Its connections are watched. */
  wagmiConfig: Config;
  /** Optional SIWX session state. See `SatelliteSiwxState` from `@tuwaio/satellite-core`. */
  siwx?: SatelliteSiwxState;
  /**
   * Legacy SIWE state, used only when `siwx` is not passed.
   *
   * @deprecated Pass `siwx` instead.
   */
  siwe?: {
    /** `false` turns off the disconnect after a rejected sign-in. */
    enabled?: boolean;
    /** Whether the user is signed in. */
    isSignedIn?: boolean;
    /** Whether the sign-in was rejected. */
    isRejected?: boolean;
  };
}

/** A list of wagmi connections, as `watchConnections` reports it. */
type WagmiConnections = Parameters<WatchConnectionsParameters['onChange']>[0];

/**
 * The connector types of the wallets that have left wagmi's list, as when a person disconnects the site in the wallet.
 * None when the list also brings a new wallet: wagmi's `reconnect` (`WagmiProvider` runs it after a page load) starts
 * the list anew with the first wallet it restores and then adds the others, so one that is missing may be on its way
 * back, and a disconnect would revoke its permission.
 *
 * @param connections - The list as it is.
 * @param previous - The list as it was.
 * @returns The connector types.
 */
const walletsThatLeft = (connections: WagmiConnections, previous: WagmiConnections): ConnectorType[] => {
  const before = new Set(previous.map(({ connector }) => connector.uid));
  if (connections.some(({ connector }) => !before.has(connector.uid))) return [];
  const walletsOf = (list: WagmiConnections) =>
    list.map(({ connector }) => getConnectorTypeFromName(OrbitAdapter.EVM, connector.name));
  const present = new Set(walletsOf(connections));
  return walletsOf(previous).filter((connectorType) => !present.has(connectorType));
};

/**
 * Keeps the Satellite Connect store in sync with wagmi, without a UI framework. `EVMConnectorsWatcher` from
 * `@tuwaio/satellite-react/evm` runs it in React apps.
 *
 * When created, it disconnects the active connection if the SIWX sign-in was rejected or failed (see
 * `SatelliteSiwxState` from `@tuwaio/satellite-core`), and sets `signMessage` on an active EVM connection that wagmi
 * reports as connected. Then it subscribes to wagmi's `watchConnections`. On every change:
 * - a wallet that has left wagmi, as when its person disconnects the site in the wallet, is disconnected in the store
 *   too, which makes another connected wallet the active one; a wallet that was not the active one needs `getState`;
 * - otherwise, unless the active connection belongs to another chain family or `connectionError` is set: while the user
 *   is signed in with SIWX, the active connection is
 *   disconnected when the wallet account or chain no longer matches the session; in all other cases the connector
 *   type, address, chain, RPC URL and `signMessage` of the wagmi connection are merged into the store.
 *
 * Pass the store's `getState` as `callbacks.getState`, so the active connection and the error are read on every event.
 * `config.siwx` is read when the watcher is created: create a new watcher when the SIWX state changes.
 *
 * @param config - The wagmi config and the optional SIWX state.
 * @param callbacks - Store state and actions.
 * @returns A function that unsubscribes from wagmi.
 *
 * @example
 * ```ts
 * import { createSatelliteConnectStore } from '@tuwaio/satellite-core';
 * import {
 *   type ConnectorEVM,
 *   createEVMConnectionsWatcher,
 *   type EVMConnection,
 *   satelliteEVMAdapter,
 * } from '@tuwaio/satellite-evm';
 * import { type Config } from '@wagmi/core';
 * import { mainnet } from 'viem/chains';
 *
 * declare const wagmiConfig: Config;
 *
 * const store = createSatelliteConnectStore<ConnectorEVM, EVMConnection>({
 *   adapter: satelliteEVMAdapter(wagmiConfig, [mainnet]),
 * });
 *
 * const { disconnect, updateActiveConnection } = store.getState();
 * export const unwatch = createEVMConnectionsWatcher(
 *   { wagmiConfig },
 *   { disconnect, updateActiveConnection, getState: store.getState },
 * );
 * ```
 */
export function createEVMConnectionsWatcher(config: EVMWatcherConfig, callbacks: EVMWatcherCallbacks): () => void {
  const { wagmiConfig } = config;
  const siwx =
    config.siwx ??
    (config.siwe
      ? {
          enabled: config.siwe.enabled,
          isSignedIn: config.siwe.isSignedIn,
          isRejected: config.siwe.isRejected,
        }
      : undefined);
  const { disconnect, updateActiveConnection } = callbacks;
  // The current store state when `getState` is passed, otherwise the values passed when the watcher was created
  const readState = () => callbacks.getState?.() ?? callbacks;

  // Track the last disconnected SIWX mismatch key so startup reconciliation and a subsequent
  // wagmi event for the exact same mismatched connection do not trigger duplicate disconnects.
  let lastSiwxDisconnectedKey: string | undefined;

  /**
   * Handles SIWX rejection scenarios.
   * If SIWX is enabled and the user has rejected signing, this will trigger a disconnect.
   *
   * @internal
   */
  const handleSiwxRejection = (): boolean => {
    const isRejected = siwx?.isRejected || siwx?.status === 'error';
    const isSignedIn = siwx?.isSignedIn ?? siwx?.isAuthenticated ?? false;
    const isEnabled = siwx?.enabled !== false;

    if (isEnabled && !isSignedIn && isRejected) {
      const { activeConnection } = readState();
      // Only disconnect connections belonging to the EVM adapter family so an EVM watcher
      // never tears down an active Solana wallet when SIWX is rejected.
      if (activeConnection && getAdapterFromConnectorType(activeConnection.connectorType) === OrbitAdapter.EVM) {
        disconnect(activeConnection.connectorType);
        return true;
      }
    }
    return false;
  };

  /**
   * Reconciles the live EVM account and chain against an enabled, signed-in SIWX session.
   * Runs both on initial watcher start and on wagmi events, regardless of `connectionError`,
   * so a stale error or missed event never leaves a mismatched session connected.
   *
   * @internal
   */
  const handleSiwxMismatch = (
    activeConnection: EVMConnection,
    currentConnection?: ReturnType<typeof getConnection>,
  ): boolean => {
    const isEnabled = siwx?.enabled !== false;
    const isSignedIn = siwx?.isSignedIn ?? siwx?.isAuthenticated ?? false;
    if (!isEnabled || !isSignedIn) {
      lastSiwxDisconnectedKey = undefined;
      return false;
    }

    const sessionAddress = siwx?.address ?? siwx?.session?.address;
    const sessionChainId = siwx?.chainId ?? siwx?.session?.chainId;
    const liveAddress = currentConnection?.address ?? activeConnection.address;
    const liveChainId = currentConnection?.chainId ?? activeConnection.chainId;

    // The session account is a CAIP-10 account ID or a plain address, its chain a CAIP-2 chain ID or a chain number
    const sessionAccount = sessionAddress && (parseCaip10AccountId(sessionAddress)?.address ?? sessionAddress);
    const addressChanged = liveAddress && sessionAccount && liveAddress.toLowerCase() !== sessionAccount.toLowerCase();

    const chainIdChanged = liveChainId && sessionChainId && toEvmChainId(sessionChainId) !== liveChainId;

    if (addressChanged || chainIdChanged) {
      const mismatchKey = `${activeConnection.connectorType}|${liveAddress ?? ''}|${liveChainId ?? ''}`;
      if (lastSiwxDisconnectedKey !== mismatchKey) {
        lastSiwxDisconnectedKey = mismatchKey;
        disconnect(activeConnection.connectorType);
      }
      return true;
    }

    lastSiwxDisconnectedKey = undefined;
    return false;
  };

  /**
   * Handles changes in wagmi connection state.
   * This function is called whenever wagmi detects connection changes
   * such as account switches, network changes, or disconnections.
   *
   * @param connections - Array of all active connections from wagmi
   * @param previousConnections - The array before the change
   * @internal
   */
  const handleConnectionsChange: WatchConnectionsParameters['onChange'] = (connections, previousConnections): void => {
    const { activeConnection, connectionError } = readState();
    const left = walletsThatLeft(connections, previousConnections);

    // A wallet that has left and was not the active one stayed among the connected ones, and `connect` of it did nothing:
    // for the store it was connected, for wagmi it was not
    const connected = callbacks.getState?.().connections ?? {};
    for (const connectorType of left) {
      if (connectorType !== activeConnection?.connectorType && connectorType in connected) disconnect(connectorType);
    }

    // Early return: Skip processing if the active connection is not an EVM connector
    if (activeConnection && getAdapterFromConnectorType(activeConnection.connectorType) !== OrbitAdapter.EVM) {
      return;
    }

    // Handle disconnection: the active wallet has left, or no connections exist
    const hasActiveLeft =
      !!activeConnection && (connections.length === 0 || left.includes(activeConnection.connectorType));
    if (hasActiveLeft) {
      disconnect(activeConnection.connectorType);
    }
    if (connections.length === 0) {
      return;
    }

    // Get current wagmi connection state
    const currentConnection = getConnection(wagmiConfig);

    // Check SIWX session mismatch before the connectionError guard so an unrelated prior
    // error cannot keep a mismatched account or chain connected. A wallet that has left is disconnected already, and
    // wagmi's current one is the wallet that takes over: its fields go to the store below, before it does
    if (activeConnection && !hasActiveLeft && handleSiwxMismatch(activeConnection, currentConnection)) {
      return;
    }

    // Guard clauses: Skip syncing fields under certain conditions
    if (!currentConnection || connectionError) {
      return;
    }

    const currentConnector = currentConnection.connector ?? activeConnection?.connector;

    // Determine the connector type, fallback to existing if connector is unavailable
    const currentConnectorType = currentConnector
      ? getConnectorTypeFromName(OrbitAdapter.EVM, currentConnector.name)
      : activeConnection?.connectorType;

    // Build the updated connector object with current connection data
    const updatedConnector: Partial<EVMConnection> = {
      connectorType: currentConnectorType,
      address: currentConnection.address,
      chainId: currentConnection.chainId,
      rpcURL: currentConnection?.chain?.rpcUrls.default.http[0],
      isConnected: true,
      ...(currentConnector ? { connector: currentConnector } : {}),
      // Pin the specific connector instance so a concurrent active-connector switch in wagmi
      // cannot redirect signing to a different wallet.
      signMessage: (message: string) =>
        signMessage(wagmiConfig, currentConnector ? { message, connector: currentConnector } : { message }),
    };

    // Update the global store with the new connector state
    updateActiveConnection(updatedConnector);
  };

  // Process initial SIWX rejection state
  const disconnectedByRejection = handleSiwxRejection();

  // Execute initial SIWX session reconciliation and signMessage sync on active EVM connection
  const { activeConnection } = readState();
  if (
    !disconnectedByRejection &&
    activeConnection &&
    getAdapterFromConnectorType(activeConnection.connectorType) === OrbitAdapter.EVM
  ) {
    const matchesActiveConnector = (connector: { uid?: string; name?: string } | undefined): boolean => {
      if (!connector) return false;
      if (activeConnection.connector?.uid && connector.uid) {
        return connector.uid === activeConnection.connector.uid;
      }
      if (connector.name) {
        return getConnectorTypeFromName(OrbitAdapter.EVM, connector.name) === activeConnection.connectorType;
      }
      return false;
    };

    const currentConnection = getConnection(wagmiConfig);
    // Match the wagmi connection against activeConnection (by uid or connectorType) so multi-wallet
    // startup never binds a different EVM connector's signMessage or address onto activeConnection.
    const currentMatchesActive =
      Boolean(currentConnection) &&
      (!currentConnection.connector || matchesActiveConnector(currentConnection.connector));

    const stateConnections = wagmiConfig.state?.connections;
    const ownEntry =
      !currentMatchesActive && stateConnections
        ? ((activeConnection.connector?.uid ? stateConnections.get(activeConnection.connector.uid) : undefined) ??
          [...stateConnections.values()].find((entry) => matchesActiveConnector(entry.connector)))
        : undefined;

    const matchedConnection = currentMatchesActive
      ? currentConnection
      : ownEntry
        ? ({
            address: ownEntry.accounts?.[0],
            chainId: ownEntry.chainId,
            connector: ownEntry.connector,
            isConnected: true,
          } as ReturnType<typeof getConnection>)
        : undefined;

    if (!handleSiwxMismatch(activeConnection, matchedConnection) && matchedConnection?.isConnected) {
      const pinnedConnector = matchedConnection.connector ?? activeConnection.connector;
      updateActiveConnection({
        connectorType: activeConnection.connectorType,
        ...(pinnedConnector ? { connector: pinnedConnector } : {}),
        // Pin the specific connector instance so signing stays bound to this wallet.
        signMessage: (message: string) =>
          signMessage(wagmiConfig, pinnedConnector ? { message, connector: pinnedConnector } : { message }),
      });
    }
  }

  // Start watching wagmi connections for changes
  const unwatch = watchConnections(wagmiConfig, {
    onChange: handleConnectionsChange,
  });

  // Return cleanup function
  return unwatch;
}
