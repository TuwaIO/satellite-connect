import { BaseAdapter, ConnectorType, OrbitAdapter, OrbitGenericAdapter, TuwaErrorState } from '@tuwaio/orbit-core';

/**
 * App metadata for creating wallet connectors, such as the wagmi `walletConnect` and `coinbaseWallet` connectors.
 * Satellite Connect does not read it; UI kits such as Nova Connect accept it to configure their connectors.
 */
export type ConnectorsInitProps = {
  /** Application name displayed in wallet interfaces */
  appName: string;
  /** Logo URL for Coinbase Wallet */
  appLogoUrl?: string;
  /** WalletConnect project ID (required for WalletConnect functionality) */
  projectId?: string;
  /** Logo for WalletConnect interface */
  appLogo?: string;
  /** Application description for WalletConnect */
  description?: string;
  /** Application URL for WalletConnect */
  appUrl?: string;
  /** Array of icon URLs for WalletConnect */
  appIcons?: string[];
};

/**
 * A wallet connection in the Satellite Connect store, as returned by the `connect` method of an adapter.
 * Chain adapters extend it with their own fields (for example `EVMConnection` from `@tuwaio/satellite-evm` and
 * `SolanaConnection` from `@tuwaio/satellite-solana`). The store keeps connections in memory only; see
 * {@link createSatelliteConnectStore} for what is saved to `localStorage`.
 */
export interface BaseConnector {
  /** Connector identifier in the form `"<adapter>:<wallet>"`, for example `"evm:metamask"` or `"solana:phantom"`. */
  connectorType: ConnectorType;
  /** Connected account: a `0x` address for EVM, a base58 address for Solana. */
  address: string | `0x${string}`;
  /**
   * Chain the wallet is connected to: a numeric chain ID for EVM (for example `1`), a cluster moniker for Solana
   * (for example `"devnet"` or `"mainnet"`). Wallet Standard calls take the Solana cluster as `solana:${chainId}`;
   * where a chain must be identified (SIWX messages, transaction records, APIs), use its CAIP-2 chain ID with the
   * genesis hash, `getSolanaChainId(chainId)` from `@tuwaio/orbit-core`.
   */
  chainId: string | number;
  /**
   * RPC URL of the connected chain, set by the adapter. EVM: the default RPC URL of the chain definition; Solana: the
   * URL configured for the cluster in the adapter's `rpcUrls`.
   */
  rpcURL: string;
  /** `true` when the account is a smart contract (for example a Safe), as reported by `checkIsContractAddress`. */
  isContractAddress: boolean;
  /** Whether the wallet reports the account as connected. */
  isConnected: boolean;
  /** Wallet icon provided by the wallet, usually a `data:` URI. */
  icon?: string;
  /**
   * Signs a UTF-8 message with the connected account and resolves to the signature: a hex string for EVM
   * (`personal_sign`), a base58 string for Solana (`solana:signMessage`). Rejects when the user declines.
   *
   * @param message - The message to sign.
   * @returns The signature.
   */
  signMessage?: (message: string) => Promise<string>;
}

/**
 * A connection in the store: the base fields, or a chain-specific connection type `W`.
 *
 * @typeParam W - Chain-specific connection type, for example `EVMConnection` from `@tuwaio/satellite-evm`.
 */
export type Connector<W extends BaseConnector> = BaseConnector | W;

/**
 * Contract of a chain adapter used by {@link createSatelliteConnectStore}. `satelliteEVMAdapter` from
 * `@tuwaio/satellite-evm` and `satelliteSolanaAdapter` from `@tuwaio/satellite-solana` implement it; implement it
 * yourself to add another chain family.
 *
 * It extends `BaseAdapter` from `@tuwaio/orbit-core`: `getExplorerUrl(url?, chainId?)` returns an explorer link (or
 * `undefined`), and the optional `getName`, `getAvatar` and `getAddress` resolve names such as ENS or SNS.
 *
 * @typeParam C - Type of the wallet connectors returned by `getConnectors` (for example a wagmi `Connector`).
 * @typeParam W - Chain-specific connection type returned by `connect`.
 */
export type SatelliteAdapter<C, W extends BaseConnector = BaseConnector> = BaseAdapter & {
  /** Chain family of the adapter. The store picks the adapter by the prefix of a `connectorType`. */
  key: OrbitAdapter;

  /**
   * Asks the wallet of `params.connectorType` to connect and returns the new connection. When the wallet library
   * already holds a connection of that wallet in this page (for example one an earlier store on the same adapter
   * opened), the adapter may take it over without a request; the EVM adapter does.
   *
   * @param params - Connection target.
   * @param params.connectorType - Connector to connect, for example `"evm:metamask"`.
   * @param params.chainId - Chain to connect to: an EVM chain ID, or a Solana cluster as a moniker (`devnet`), a
   * Wallet Standard chain (`solana:devnet`) or a CAIP-2 chain ID with the genesis hash.
   * @returns The connection.
   * @throws {Error} When no wallet matches `connectorType` or the wallet rejects the request.
   */
  connect: (params: { connectorType: ConnectorType; chainId: number | string }) => Promise<Connector<W>>;

  /**
   * Restores the connection of a wallet that still authorizes the app, without a prompt: `initializeAutoConnect` uses
   * it for the last connected wallet (and inside Safe{Wallet} for the Safe connector) instead of `connect`. A wallet
   * that the wallet library already holds in this page is taken as it is. When the connection is on another chain
   * than `params.chainId`, the adapter may ask the wallet to switch; when it cannot switch, the connection stays on
   * its chain. Without this method, `initializeAutoConnect` calls `connect`, which may prompt.
   *
   * @param params - Connection target.
   * @param params.connectorType - Connector to restore, for example `"evm:metamask"`.
   * @param params.chainId - Chain of the saved connection.
   * @returns The connection, or `undefined` when the wallet does not authorize the app without a prompt (for example
   * a locked wallet, or a wallet in which the user disconnected the site).
   * @throws {Error} When no wallet matches `connectorType` or the wallet fails for another reason.
   */
  reconnect?: (params: { connectorType: ConnectorType; chainId: number | string }) => Promise<Connector<W> | undefined>;

  /**
   * Lists the connections this adapter object opened in this page (with `connect` or `reconnect`), that are still open
   * and that it has not disconnected. Stores that share one adapter object share these connections (a provider that
   * mounts again on the same adapters finds the wallets the earlier store connected). Connections that the wallet
   * library opened or restored by itself (for example the wagmi connections that `WagmiProvider` restores from the
   * wagmi storage), and those of other adapter objects or other tabs, are not listed. `initializeAutoConnect`
   * disconnects the listed connections except the last connected wallet; without this method it disconnects only the
   * connections of the store.
   *
   * @returns The connections, possibly empty.
   */
  getLiveConnections?: () => Promise<Connector<W>[]>;

  /**
   * Disconnects the wallet of `activeConnector`, or, when it is omitted, every connection this adapter object opened in
   * this page and has not disconnected (the connections `getLiveConnections` lists). Wallets this adapter did not
   * connect must not be asked to disconnect: wallets such as MetaMask revoke the site's permission for every tab of the
   * origin.
   *
   * @param activeConnector - The connection to disconnect.
   * @returns Resolves when the wallet has been asked to disconnect.
   */
  disconnect: (activeConnector?: Connector<W>) => Promise<void>;

  /**
   * Lists the wallets this adapter can connect to right now.
   *
   * @returns The adapter key and its connectors.
   */
  getConnectors: () => {
    /** The adapter key. */
    adapter: OrbitAdapter;
    /** The wallets available now. */
    connectors: C[];
  };

  /**
   * Calls `onChange` whenever the wallets that `getConnectors` lists may have changed: a wallet was added (for example
   * the installed EIP-6963 wallets that wagmi adds when it hydrates a config created with `ssr: true`, or a Wallet
   * Standard wallet that registers after the page loads) or removed. `onChange` takes no arguments: read the list again
   * with `getConnectors`. It may also run when the list stayed the same. Without this method, the store cannot tell
   * that the list changed. The store calls it only in the browser, and only while its own `watchConnectors` has
   * subscribers.
   *
   * @param onChange - Called after the list may have changed.
   * @returns Stops the subscription.
   */
  watchConnectors?: (onChange: () => void) => () => void;

  /**
   * Moves the connection to `chainId` when it is on another chain. EVM: asks the wallet to switch networks. Solana:
   * there is no wallet request; the connection's `chainId` and `rpcURL` are updated through `updateActiveConnector`.
   *
   * @param chainId - Target chain.
   * @param currentChainId - Chain the connection is on now.
   * @param updateActiveConnector - Merges fields into the connection in the store.
   * @param connectorType - Optional target connector type when switching a specific connection.
   * @returns Resolves when the switch is done.
   * @throws {Error} When the wallet rejects or cannot switch.
   */
  checkAndSwitchNetwork: (
    chainId: string | number,
    currentChainId?: string | number,
    updateActiveConnector?: (connector: Partial<Connector<W>>) => void,
    connectorType?: ConnectorType,
  ) => Promise<void>;

  /**
   * Reads the native balance of an address over RPC.
   *
   * @param address - Account to read.
   * @param chainId - Chain to read it on.
   * @returns The balance as a decimal string in whole units (for example `"1.5"`) and the currency symbol.
   * @throws {Error} When the RPC request fails.
   */
  getBalance: (address: string, chainId: number | string) => Promise<{ value: string; symbol: string }>;

  /**
   * Checks whether an address is a smart contract. The store calls it after every new connection and saves the
   * result in `isContractAddress`.
   *
   * @param params - Address and chain to check.
   * @param params.address - Account to check.
   * @param params.chainId - Chain to check it on.
   * @returns `true` for a contract account.
   */
  checkIsContractAddress?: (params: { address: string; chainId: string | number }) => Promise<boolean>;

  /**
   * Returns the chain of the Safe connector. `initializeAutoConnect` calls it when the app runs in an HTTPS iframe and
   * treats a chain ID as "inside Safe{Wallet}", so it must resolve to a chain ID only there; a rejection is treated
   * like `undefined`.
   *
   * @returns The chain ID, or `undefined` when there is no Safe connector.
   */
  getSafeConnectorChainId?: () => Promise<number | undefined>;

  /**
   * Makes an already connected wallet the active one in the wallet library.
   *
   * @param connectorType - Connector to activate.
   * @returns Resolves when the wallet is active.
   * @throws {Error} When the connector is not found or cannot be activated.
   */
  switchConnection?: (connectorType: ConnectorType) => Promise<void>;
};

/**
 * State and actions of the store created by {@link createSatelliteConnectStore}.
 *
 * `connect`, `disconnect`, `disconnectAll`, `switchConnection` and `switchNetwork` never reject: failures are stored in
 * `connectionError` or `switchNetworkError`, or logged to the console.
 *
 * @typeParam C - Type of the wallet connectors of the adapters.
 * @typeParam W - Chain-specific connection type.
 */
export type ISatelliteConnectStore<C, W extends BaseConnector = BaseConnector> = {
  /**
   * Returns the adapter for a chain family. With an array of adapters, the first one is returned (and a warning is
   * logged) when none has this key; a single adapter is returned for any key. `connect` and `initializeAutoConnect`
   * do not use this fallback.
   *
   * @param adapterKey - Chain family.
   * @returns The adapter, or `undefined` when the adapter array is empty.
   */
  getAdapter: (adapterKey: OrbitAdapter) => SatelliteAdapter<C, W> | undefined;
  /**
   * Lists the wallets every adapter can connect to right now.
   *
   * @returns Connectors by adapter key.
   */
  getConnectors: () => Partial<Record<OrbitAdapter, C[]>>;
  /**
   * Calls `onChange` whenever the wallets that `getConnectors` lists may have changed, for each adapter that implements
   * `watchConnectors` (`satelliteEVMAdapter` from `@tuwaio/satellite-evm` and `satelliteSolanaAdapter` from
   * `@tuwaio/satellite-solana` do). Wallets are added after the page loads: wagmi adds the installed EIP-6963 wallets
   * when a config created with `ssr: true` is hydrated (`EVMConnectorsWatcher` from `@tuwaio/satellite-react/evm`
   * hydrates it one task after mount), EIP-6963 wallets can announce themselves later, and Wallet Standard wallets
   * register when their extension is ready. A list of wallets that is on screen, such as a connect modal, reads
   * `getConnectors` again on each call. Adapters without `watchConnectors` are not followed: their lists change only
   * when they are read again.
   *
   * The store subscribes to the adapters on the first call and unsubscribes when the last subscription stops (an
   * in-memory subscription, nothing is stored): call it in the browser (for example in an effect) and stop it when the
   * list is no longer shown. On the server (no `window`) it subscribes to nothing and returns a function that does
   * nothing. When `updateParameters` replaces the adapters while a subscription runs, the store moves it to the new
   * adapters and calls `onChange` once. `onChange` runs inside the update of the wallet library; an error it throws is
   * logged to the console and does not reach the other subscribers or the wallet library. An adapter whose
   * `watchConnectors`, or the function it returned, throws is logged the same way and the other adapters are still
   * followed.
   *
   * @param onChange - Called with no arguments after the list may have changed (also when it stayed the same).
   * @returns Stops this subscription. Calling it again does nothing.
   */
  watchConnectors: (onChange: () => void) => () => void;
  /**
   * Restores the connection after a page load. Call it once, on the client (`SatelliteConnectProvider` does).
   *
   * Waits 300 ms, clears `connectionError` and `switchNetworkError`, removes the impersonated address from
   * `localStorage` and the entries older than 7 days from the recently connected list. It never asks a wallet that this
   * page does not hold to disconnect: wallets such as MetaMask revoke the site's permission for every tab of the origin,
   * which would drop the wallet in the other tabs and make the next restore prompt. Then:
   * - Inside Safe{Wallet}, with or without `autoConnect`, it disconnects the other connections this page holds (see
   *   below) and restores the Safe connector (`"evm:safe"`) after 100 ms: with the adapter's `reconnect`, or with
   *   `connect` when the adapter has no `reconnect` or it resolves to `undefined`. The app counts as running inside
   *   Safe{Wallet} when it is in an HTTPS iframe and the EVM adapter's `getSafeConnectorChainId` returns a chain ID
   *   (the Safe connector of wagmi gets it from the Safe{Wallet} parent window, whose origin must be allowed by its
   *   options, see `safeSdkOptions` from `@tuwaio/satellite-evm`).
   * - Otherwise, without `autoConnect`, it disconnects nothing and connects nothing.
   * - With `autoConnect`, it reads the last connection (from `sessionStorage` first, then `localStorage`) and
   *   disconnects the connections this page holds except the one of the last connected wallet: the connections of the
   *   store and those the adapters opened and list with `getLiveConnections` (for example the wallets an earlier store
   *   on the same adapters connected). Connections that the wallet library restored by itself (for example wagmi
   *   connections restored by `WagmiProvider`) are left as they are. Then it restores the last wallet after 100 ms,
   *   unless its wallet needs a user action to connect (impersonated, WalletConnect, Coinbase/Base Account, Bitget) or
   *   no adapter of its chain family is configured (another app on the same origin may have saved it); a live
   *   connection of such a last wallet is kept, but not added to the store.
   *   Before restoring, it waits up to 1.5 s for the adapter to list the wallet (Wallet Standard and EIP-6963 wallets
   *   register after the page loads; the connector type is derived from the connector `name`, as the adapters do, and
   *   an adapter with connectors without a `name` is not waited for). A wallet that does not appear (the extension was
   *   removed) is skipped without a `connectionError`: its last connection is removed from `localStorage` and
   *   `sessionStorage`, so later page loads do not wait for it, and it stays in the recently connected list. The
   *   wallet is restored with the adapter's `reconnect`, without a prompt, in the chain of the last connection; a
   *   wallet that no longer authorizes the app (locked, or the site was disconnected in the wallet) is skipped without
   *   a prompt and without a `connectionError`, and its last connection is kept for the next page load. An adapter
   *   without `reconnect` connects the wallet with `connect`, which may prompt. A restored wallet goes through the
   *   same steps as `connect` (contract check, `callbackAfterConnected`, last connection and recently connected list
   *   saved). Other wallets of the last session are not restored and stay authorized in their extensions; when the
   *   user picks one, it connects through the adapter's `connect`, which may show the wallet's prompt.
   *
   * A wallet the user chooses with `connect` meanwhile comes first: this call stops if it has not reached the wallet
   * yet, and a wallet it restores after that joins `connections` as a second wallet (see `connect`).
   *
   * Sets `isAutoConnectFinished` to `false` when it starts and to `true` when it finishes. When calls overlap (React
   * Strict Mode runs effects twice in development), only the last one started sets it to `true`.
   *
   * @param autoConnect - Whether to restore the last connected wallet.
   * @returns Resolves when done.
   * @throws {Error} Rejects only when `localStorage` cannot be accessed.
   */
  initializeAutoConnect: (autoConnect: boolean) => Promise<void>;
  /**
   * Connects a wallet and makes it the active connection. When it is already connected, it only becomes active.
   *
   * Sets `connecting`, calls the adapter's `connect` and `checkIsContractAddress` (on the chain the wallet is connected
   * to; a failure of this check is logged, and `isContractAddress` stays as the adapter gave it), awaits
   * `callbackAfterConnected`, then saves the last connection (with that chain) and the recently connected
   * list to `localStorage`, unless the wallet was disconnected (also by the callback) or another connected wallet was
   * made active meanwhile. Errors (including errors thrown
   * by `callbackAfterConnected`) are stored in `connectionError`. When no adapter of the connector's chain family (the
   * prefix of `connectorType`) is configured, no adapter is called and the error is
   * `No adapter found for connector type: <connectorType>`.
   *
   * With a gate (see `setConnectionGate`) the wallet appears only after it has passed, and a refusal is stored in
   * `connectionError`.
   *
   * A `connect` of another wallet leaves this attempt (or a restore of `initializeAutoConnect`) behind: `connecting`,
   * `connectionError`, the active wallet and the saved last connection follow the later one. A wallet left behind that
   * still answers joins `connections` as a second wallet, and the adapter goes back to the active wallet with its
   * `switchConnection`. Its error is only logged.
   *
   * @param params - Connection target.
   * @param params.connectorType - Connector to connect, for example `"evm:metamask"`.
   * @param params.chainId - Chain to connect to.
   * @returns Resolves when done; never rejects.
   */
  connect: (params: { connectorType: ConnectorType; chainId: number | string }) => Promise<void>;
  /**
   * Disconnects one wallet, or all wallets when `connectorType` is omitted. When the active wallet is disconnected
   * and others remain, the first remaining one becomes active. The active one is then saved as the last connection in
   * `localStorage`; when no wallet is active, the last connection is removed, and with the last wallet the impersonated
   * address too. Calls made while a disconnect is running are ignored.
   *
   * With a gate (see `setConnectionGate`) the wallet that takes over is asked first. The wallet that was disconnected
   * stays `activeConnection` until the answer, and `disconnecting` stays `true`. The wait ends without an answer when
   * the active wallet changes in another way: with a `disconnect` of another wallet or of all of them, which goes ahead
   * then, a `connect` or a `switchConnection`.
   *
   * @param connectorType - Connector to disconnect.
   * @returns Resolves when done; never rejects.
   */
  disconnect: (connectorType?: ConnectorType) => Promise<void>;
  /**
   * Disconnects every connection of the store through its adapter, then calls every adapter's `disconnect` without a
   * connection, so it also closes the other connections the adapters opened in this page (errors are ignored). Clears
   * the connections and errors and removes the impersonated address from `localStorage`. The last connection is kept,
   * so `initializeAutoConnect` can restore it. Use it for an explicit "disconnect all", such as a logout:
   * `initializeAutoConnect` does not call it. While it runs, a `disconnect` of one wallet, which the connection watchers
   * call for each wallet that has left, makes no other wallet active and asks none to pass the gate.
   *
   * @returns Resolves when done.
   */
  disconnectAll: () => Promise<void>;
  /**
   * Whether the saved connection outlives the browser session: `true` keeps the last connection and the recent wallets
   * in `localStorage`, so `initializeAutoConnect` reconnects the wallet after any page load until it is disconnected;
   * `false` keeps them in `sessionStorage`, so the wallet is reconnected only until the tab closes. Starts as the
   * `rememberWallet` parameter (default `true`); `initializeAutoConnect` sets it to the choice the restored connection
   * was saved with.
   */
  rememberWallet: boolean;
  /**
   * Sets `rememberWallet`, for example from a "Remember this wallet" checkbox, and moves the saved active connection
   * and the recent entries of the connected wallets to the matching storage.
   *
   * @param remember - Keep the connection after the tab closes.
   */
  setRememberWallet: (remember: boolean) => void;
  /** `true` while `connect` is running. */
  connecting: boolean;
  /** `true` while `disconnect` is running. */
  disconnecting: boolean;
  /**
   * `false` until the last started `initializeAutoConnect` finishes (with or without a connection, also when it
   * rejects), then `true`. Until then, a missing `activeConnection` may still be restored: use this flag to tell a
   * wallet that is reconnecting after a page load from one that is not coming back. It stays `false` when
   * `initializeAutoConnect` is never called.
   */
  isAutoConnectFinished: boolean;
  /** Error of the last failed `connect` or `disconnect`, normalized with `normalizeError` from `@tuwaio/orbit-core`. */
  connectionError?: TuwaErrorState;
  /**
   * Sets `connectionError`, for example after a failed validation in your UI.
   *
   * @param error - The error to show.
   */
  setConnectionError: (error: TuwaErrorState) => void;
  /**
   * Sets what a wallet must pass to count as connected, or removes it with `undefined`. `connect`, a restore of
   * `initializeAutoConnect`, `switchConnection` and the wallet that takes over after `disconnect` all go through it. A wallet
   * refused by `connect` is disconnected in its adapter, which may revoke the permission of the site, with `connectionError`
   * set; one refused by a restore stays open in its adapter with no error, so a later `connect` asks no second prompt; one
   * refused by `switchConnection` stays connected and inactive, with `connectionError` set. It is kept apart from
   * `updateParameters`, so a provider that updates its parameters does not remove it. In memory only.
   *
   * @param gate - The gate. See {@link SatelliteConnectionGate}.
   */
  setConnectionGate: (gate: SatelliteConnectionGate<W> | undefined) => void;
  /** The active connection, or `undefined` when no wallet is connected. */
  activeConnection?: Connector<W>;
  /** All connected wallets by connector type. Several wallets can be connected at once; one of them is active. */
  connections: Record<ConnectorType, Connector<W>>;
  /** Clears `connectionError`. */
  resetConnectionError: () => void;
  /**
   * Merges fields into the connection of `connector.connectorType`, or into the active connection when it is omitted.
   * Does nothing when that connector is not connected. When the active connection gets an `address` or a `chainId`, the
   * last connection in `localStorage` is updated. The connection watchers call it on wallet events.
   *
   * @param connector - Fields to merge.
   */
  updateActiveConnection: (connector: Partial<Connector<W>>) => void;
  /**
   * Makes a connected wallet the active connection (through the adapter's `switchConnection`) and saves it as the
   * last connection in `localStorage`. Does nothing, with a warning, when the connector is not connected; errors are
   * logged.
   *
   * @param connectorType - Connector to activate.
   * @returns Resolves when done; never rejects.
   */
  switchConnection: (connectorType: ConnectorType) => Promise<void>;
  /**
   * Moves a connection to another chain with the adapter's `checkAndSwitchNetwork`. Errors are stored in
   * `switchNetworkError`. Does nothing when there is no such connection.
   *
   * @param chainId - Target chain.
   * @param connectorType - Connection to switch; the active connection when omitted.
   * @returns Resolves when done; never rejects.
   */
  switchNetwork: (chainId: string | number, connectorType?: ConnectorType) => Promise<void>;
  /** Error of the last failed `switchNetwork`, normalized with `normalizeError` from `@tuwaio/orbit-core`. */
  switchNetworkError?: TuwaErrorState;
  /** Clears `switchNetworkError`. */
  resetSwitchNetworkError: () => void;
  /**
   * Replaces the adapters and `callbackAfterConnected` used by later actions. The state is not reset. Subscriptions of
   * `watchConnectors` move to the new adapters (and are called once); with the same adapter objects, even in a new
   * array, they stay as they are.
   *
   * @param parameters - New store parameters.
   */
  updateParameters: (parameters: SatelliteConnectStoreInitialParameters<C, W>) => void;
};

/**
 * Callback run by `connect` after a new wallet is connected, with the connection (including `isContractAddress`).
 * `connect` awaits it; if it throws or rejects, the error is stored in `connectionError` and the connection is not
 * saved as the last connection.
 *
 * @typeParam W - Chain-specific connection type.
 * @param connector - The new active connection.
 * @returns Nothing, or a promise that `connect` awaits.
 */
export type ConnectedCallback<W extends BaseConnector = BaseConnector> = (
  connector: Connector<W>,
) => void | Promise<void>;

/**
 * What a wallet must pass to count as connected, such as a sign-in. It runs after the wallet has connected and before the
 * store shows it: while it runs `connecting` stays `true` and neither `activeConnection` nor `connections` hold the wallet.
 * Throw or reject to refuse it, and the store goes on as if it had never connected.
 *
 * @typeParam W - Chain-specific connection type.
 * @param connection - The wallet, which can already sign with `signMessage`.
 * @param context - Why it is asked.
 * @param context.isRestore - Whether the wallet comes back after a page load, when nobody has asked for it: refuse a wallet
 * that needs something of a person instead of asking.
 * @returns Resolves when it passes.
 * @throws What it throws is the refusal: it goes to `connectionError`, except for a restore.
 */
export type SatelliteConnectionGate<W extends BaseConnector = BaseConnector> = (
  connection: Connector<W>,
  context: { isRestore: boolean },
) => Promise<void> | void;

/**
 * Parameters of {@link createSatelliteConnectStore}: `adapter` (one adapter or an array, one per chain family) and an
 * optional `callbackAfterConnected`.
 *
 * @typeParam C - Type of the wallet connectors of the adapters.
 * @typeParam W - Chain-specific connection type.
 */
export type SatelliteConnectStoreInitialParameters<C, W extends BaseConnector = BaseConnector> = OrbitGenericAdapter<
  SatelliteAdapter<C, W>
> & {
  /** Runs after a new wallet is connected. See {@link ConnectedCallback}. */
  callbackAfterConnected?: ConnectedCallback<W>;
  /**
   * The initial `rememberWallet` of the store: `false` saves connections in `sessionStorage` until the user asks to
   * remember the wallet. Defaults to `true` (`localStorage`). Read once, when the store is created.
   */
  rememberWallet?: boolean;
};

/**
 * SIWX (Sign-In With X) state read by the connection watchers (`createEVMConnectionsWatcher` from
 * `@tuwaio/satellite-evm`, `createSolanaConnectionsWatcher` from `@tuwaio/satellite-solana` and the React watcher
 * components). The result of `useSiwxSession()` from `@tuwaio/siwx-react` matches it.
 *
 * The watchers disconnect the wallet when the user is not signed in and the sign-in was rejected or failed, and,
 * while the user is signed in, when the wallet switches to another account (EVM and Solana) or chain (EVM) than the
 * session. It is UI state: servers must verify the session themselves.
 */
export interface SatelliteSiwxState {
  /** `false` turns off the disconnect after a rejected or failed sign-in. Defaults to enabled. */
  enabled?: boolean;
  /** Whether the user is signed in. */
  isSignedIn?: boolean;
  /** Same as `isSignedIn`; the name used by `useSiwxSession()` from `@tuwaio/siwx-react`. */
  isAuthenticated?: boolean;
  /** Whether the sign-in was rejected or failed. */
  isRejected?: boolean;
  /** Sign-in status. `"error"` counts as a rejected sign-in. */
  status?: string;
  /**
   * Account of the session, as a CAIP-10 account ID (for example `eip155:1:0xAb…`) or a plain address. The watchers
   * read it with `parseCaip10AccountId` from `@tuwaio/orbit-core` and compare it case-insensitively for EVM and exactly
   * for Solana.
   */
  address?: string;
  /**
   * Chain of the session, as a CAIP-2 chain ID (for example `eip155:1`) or a chain number. Used for EVM only, read with
   * `toEvmChainId` from `@tuwaio/orbit-core`.
   */
  chainId?: string;
  /** Session with `address` and `chainId`, used when the top-level fields are missing. */
  session?: {
    /** Account of the session. */
    address?: string;
    /** Chain of the session. */
    chainId?: string;
  } | null;
}
