import { address as toSolanaAddress, getAddressEncoder, isAddress as isSolanaKitAddress } from '@solana/kit';
import { readBrowserStorage } from '@tuwaio/orbit-core';
import { getWallets } from '@wallet-standard/app';
import type { IdentifierArray, Wallet, WalletAccount, WalletIcon } from '@wallet-standard/base';
import type {
  StandardConnectFeature,
  StandardConnectInput,
  StandardConnectOutput,
  StandardDisconnectFeature,
  StandardEventsChangeProperties,
  StandardEventsFeature,
  StandardEventsListeners,
  StandardEventsNames,
} from '@wallet-standard/features';
import { StandardConnect, StandardDisconnect, StandardEvents } from '@wallet-standard/features';

/**
 * Local storage key used to pass a Solana address to {@link ImpersonatedSolanaWallet}.
 * Matches `IMPERSONATED_SOLANA_ADDRESS_STORAGE_KEY` from `@tuwaio/orbit-core` and is kept
 * separate from the EVM impersonated address key (`'satellite-connect:impersonatedAddress'`).
 *
 * @internal
 */
export const IMPERSONATED_SOLANA_ADDRESS_STORAGE_KEY = 'satellite-connect:impersonatedSolanaAddress';

/**
 * Default Wallet Standard display name for {@link ImpersonatedSolanaWallet}.
 * Normalizes via `formatConnectorName` to `'impersonatedwallet'`, producing connector type
 * `'solana:impersonatedwallet'`.
 *
 * @internal
 */
export const IMPERSONATED_SOLANA_WALLET_NAME = 'Impersonated Connector';

/**
 * Default Solana Wallet Standard chains supported by {@link ImpersonatedSolanaWallet}.
 *
 * @internal
 */
export const IMPERSONATED_SOLANA_WALLET_CHAINS = [
  'solana:mainnet',
  'solana:devnet',
  'solana:testnet',
  'solana:localnet',
] as const;

/**
 * Default Wallet Standard icon for {@link ImpersonatedSolanaWallet}: the canonical 16×16 TUWA
 * orange pixel mask with fixed colors on a scanline tile.
 *
 * Uses explicit palette colors rather than `currentColor` because Wallet Standard icons are
 * rendered through `<img>` data URIs, where `currentColor` cannot inherit the page theme and
 * falls back to black on dark surfaces.
 *
 * @internal
 */
export const IMPERSONATED_SOLANA_WALLET_ICON: WalletIcon =
  'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxNiAxNiIgc2hhcGUtcmVuZGVyaW5nPSJjcmlzcEVkZ2VzIj48cmVjdCB3aWR0aD0iMTYiIGhlaWdodD0iMTYiIGZpbGw9IiNmMDVhMTQiLz48cGF0aCBmaWxsPSIjZTM0ZjBkIiBkPSJNMCAxaDE2djFIMHpNMCAzaDE2djFIMHpNMCA1aDE2djFIMHpNMCA3aDE2djFIMHpNMCA5aDE2djFIMHpNMCAxMWgxNnYxSDB6TTAgMTNoMTZ2MUgwek0wIDE1aDE2djFIMHoiLz48cGF0aCBmaWxsPSIjZjJmMWVlIiBkPSJNMSA1aDJ2MWgtMnpNMTMgNWgydjFoLTJ6TTEgNmg0djFoLTR6TTExIDZoNHYxaC00ek0xIDdoMTR2MWgtMTR6TTAgOGgzdjFoLTN6TTYgOGg0djFoLTR6TTEzIDhoM3YxaC0zek0wIDloNHYxaC00ek02IDloNHYxaC00ek0xMiA5aDR2MWgtNHpNMSAxMGg2djFoLTZ6TTkgMTBoNnYxaC02ek0yIDExaDR2MWgtNHpNMTAgMTFoNHYxaC00ek0zIDEyaDJ2MWgtMnpNMTEgMTJoMnYxaC0yeiIvPjxwYXRoIGZpbGw9IiMxMDEwMTQiIGQ9Ik00IDhoMnYyaC0yek0xMCA4aDJ2MmgtMnoiLz48cGF0aCBmaWxsPSIjZmZjOWFkIiBkPSJNMyA4aDF2MWgtMXpNMTIgOGgxdjFoLTF6Ii8+PC9zdmc+';

const SOLANA_SIGN_MESSAGE_FEATURE = 'solana:signMessage' as const;
const SOLANA_SIGN_TRANSACTION_FEATURE = 'solana:signTransaction' as const;
const SOLANA_SIGN_AND_SEND_TRANSACTION_FEATURE = 'solana:signAndSendTransaction' as const;
const SOLANA_PUBLIC_KEY_BYTE_LENGTH = 32;

/**
 * Error thrown whenever a signing or transaction-sending operation is attempted on a view-only
 * {@link ImpersonatedSolanaWallet}.
 *
 * @internal
 */
export class ImpersonatedSolanaReadOnlyError extends Error {
  /** Machine-readable error code identifying a view-only impersonated wallet refusal. */
  readonly code = 'IMPERSONATED_SOLANA_READ_ONLY' as const;

  constructor(message: string) {
    super(message);
    this.name = 'ImpersonatedSolanaReadOnlyError';
  }
}

/**
 * Wallet Standard `solana:signMessage` feature that always refuses signing.
 *
 * @internal
 */
export type ImpersonatedSolanaSignMessageFeature = {
  readonly [SOLANA_SIGN_MESSAGE_FEATURE]: {
    readonly version: '1.0.0';
    readonly signMessage: (...inputs: readonly unknown[]) => Promise<never>;
  };
};

/**
 * Wallet Standard `solana:signTransaction` feature that always refuses signing.
 *
 * @internal
 */
export type ImpersonatedSolanaSignTransactionFeature = {
  readonly [SOLANA_SIGN_TRANSACTION_FEATURE]: {
    readonly version: '1.0.0';
    readonly supportedTransactionVersions: readonly ('legacy' | 0)[];
    readonly signTransaction: (...inputs: readonly unknown[]) => Promise<never>;
  };
};

/**
 * Wallet Standard `solana:signAndSendTransaction` feature that always refuses signing and sending.
 *
 * @internal
 */
export type ImpersonatedSolanaSignAndSendTransactionFeature = {
  readonly [SOLANA_SIGN_AND_SEND_TRANSACTION_FEATURE]: {
    readonly version: '1.0.0';
    readonly supportedTransactionVersions: readonly ('legacy' | 0)[];
    readonly signAndSendTransaction: (...inputs: readonly unknown[]) => Promise<never>;
  };
};

/**
 * Complete set of Wallet Standard features exposed by {@link ImpersonatedSolanaWallet}.
 * `solana:signIn` and `solana:signOffchainMessage` are intentionally absent; every signing and
 * sending feature unconditionally rejects with a view-only error.
 *
 * @internal
 */
export type ImpersonatedSolanaWalletFeatures = StandardConnectFeature &
  StandardDisconnectFeature &
  StandardEventsFeature &
  ImpersonatedSolanaSignMessageFeature &
  ImpersonatedSolanaSignTransactionFeature &
  ImpersonatedSolanaSignAndSendTransactionFeature;

/**
 * Options of {@link registerImpersonatedSolanaWallet}.
 */
export type ImpersonatedSolanaWalletParameters = {
  /**
   * Optional Solana Base58 address to impersonate when none was set with `solanaImpersonatedHelpers` of
   * `@tuwaio/orbit-core`.
   */
  address?: string;
  /**
   * Optional Wallet Standard display name. Defaults to `'Impersonated Connector'`, whose connector type is
   * `'solana:impersonatedwallet'`.
   */
  name?: string;
  /**
   * Optional Wallet Standard icon data URI.
   */
  icon?: WalletIcon;
  /**
   * Optional list of Solana Wallet Standard chain identifiers. Every entry must start with `'solana:'`.
   */
  chains?: readonly `solana:${string}`[];
  /**
   * Simulated wallet errors (mirroring `ImpersonatedParameters['features']` in `@tuwaio/satellite-evm`).
   * `true` throws a default rejection error; an `Error` instance is thrown as is.
   * Signing and sending are always refused, also when set to `false` or omitted.
   */
  features?: {
    /** Error thrown by `standard:connect`. */
    connectError?: boolean | Error;
    /** Error thrown by `standard:disconnect`. */
    disconnectError?: boolean | Error;
    /** Simulated error thrown by `solana:signMessage`. */
    signMessageError?: boolean | Error;
    /** Simulated error thrown by `solana:signTransaction`. */
    signTransactionError?: boolean | Error;
    /** Simulated error thrown by `solana:signAndSendTransaction`. */
    signAndSendTransactionError?: boolean | Error;
  };
};

const addressEncoder = getAddressEncoder();

function resolveSimulatedError(flag: boolean | Error | undefined, defaultSimulatedMessage: string): Error | undefined {
  if (!flag) return undefined;
  if (flag instanceof Error) return flag;
  return new Error(defaultSimulatedMessage);
}

/**
 * View-only Wallet Standard wallet for impersonating any valid Solana Base58 public key.
 *
 * Security invariants:
 * - Never generates, stores, or accesses any secret key material.
 * - Validates every address as a canonical 32-byte Base58 Solana public key using `@solana/kit`
 *   and exposes the decoded 32-byte `publicKey` on its `WalletAccount`.
 * - Never signs messages or transactions and never submits transactions: `solana:signMessage`,
 *   `solana:signTransaction`, and `solana:signAndSendTransaction` always reject immediately with
 *   {@link ImpersonatedSolanaReadOnlyError} (or a configured simulated error). `solana:signIn`
 *   and `solana:signOffchainMessage` are absent, so SIWX sign-in is unavailable.
 *
 * @internal
 */
export class ImpersonatedSolanaWallet implements Wallet {
  /** The version of the Wallet Standard the wallet implements. */
  readonly version = '1.0.0' as const;
  /** Always `true`: the wallet signs and sends nothing. */
  readonly isReadOnly = true as const;
  /** The name in wallet lists, from which the connector type is made. */
  readonly name: string;
  /** The icon in wallet lists, a data URI. */
  readonly icon: WalletIcon;
  /** The Solana chains the wallet offers, such as `solana:mainnet`. */
  readonly chains: IdentifierArray;

  #accounts: readonly WalletAccount[] = Object.freeze([]);
  #configuredAddress: string | undefined;
  #listeners = new Set<StandardEventsListeners['change']>();
  #featureErrors: NonNullable<ImpersonatedSolanaWalletParameters['features']>;
  #features: ImpersonatedSolanaWalletFeatures;

  constructor(parameters: ImpersonatedSolanaWalletParameters = {}) {
    const chains = parameters.chains ?? IMPERSONATED_SOLANA_WALLET_CHAINS;
    if (chains.length === 0 || chains.some((chain) => typeof chain !== 'string' || !chain.startsWith('solana:'))) {
      throw new Error('[SATELLITE-SOLANA] Every chain of ImpersonatedSolanaWallet must use the "solana:" namespace.');
    }

    this.name = parameters.name ?? IMPERSONATED_SOLANA_WALLET_NAME;
    this.icon = parameters.icon ?? IMPERSONATED_SOLANA_WALLET_ICON;
    this.chains = Object.freeze([...chains]);
    this.#configuredAddress = parameters.address;
    this.#featureErrors = parameters.features ?? {};

    this.#features = Object.freeze({
      [StandardConnect]: Object.freeze({
        version: '1.0.0' as const,
        connect: (input?: StandardConnectInput) => this.#connect(input),
      }),
      [StandardDisconnect]: Object.freeze({
        version: '1.0.0' as const,
        disconnect: () => this.#disconnect(),
      }),
      [StandardEvents]: Object.freeze({
        version: '1.0.0' as const,
        on: <E extends StandardEventsNames>(event: E, listener: StandardEventsListeners[E]) =>
          this.#on(event, listener),
      }),
      [SOLANA_SIGN_MESSAGE_FEATURE]: Object.freeze({
        version: '1.0.0' as const,
        signMessage: () => this.#refuseSignMessage(),
      }),
      [SOLANA_SIGN_TRANSACTION_FEATURE]: Object.freeze({
        version: '1.0.0' as const,
        supportedTransactionVersions: Object.freeze(['legacy', 0] as const),
        signTransaction: () => this.#refuseSignTransaction(),
      }),
      [SOLANA_SIGN_AND_SEND_TRANSACTION_FEATURE]: Object.freeze({
        version: '1.0.0' as const,
        supportedTransactionVersions: Object.freeze(['legacy', 0] as const),
        signAndSendTransaction: () => this.#refuseSignAndSendTransaction(),
      }),
    });
  }

  /** The impersonated account while the wallet is connected, otherwise empty. `standard:events` reports a change. */
  get accounts(): readonly WalletAccount[] {
    return this.#accounts;
  }

  /** The features of the wallet: connecting, disconnecting and events work, signing and sending always refuse. */
  get features(): ImpersonatedSolanaWalletFeatures {
    return this.#features;
  }

  /**
   * Updates or clears the fallback in-memory Solana address used when `localStorage` has no
   * impersonated Solana address set.
   */
  setAddress(address: string | null | undefined): void {
    this.#configuredAddress = address ?? undefined;
  }

  #emitChange(properties: StandardEventsChangeProperties): void {
    for (const listener of [...this.#listeners]) {
      try {
        listener(properties);
      } catch {
        // Isolate subscriber failures so all listeners receive updates
      }
    }
  }

  #resolveValidatedAddress(): { address: string; publicKey: Uint8Array } {
    const storedRaw = readBrowserStorage(IMPERSONATED_SOLANA_ADDRESS_STORAGE_KEY);
    const hasStored = typeof storedRaw === 'string' && storedRaw.trim().length > 0;
    const candidate = hasStored
      ? storedRaw.trim()
      : typeof this.#configuredAddress === 'string' && this.#configuredAddress.trim().length > 0
        ? this.#configuredAddress.trim()
        : undefined;

    if (!candidate) {
      throw new Error('[SATELLITE-SOLANA] No impersonated Solana address is configured.');
    }

    if (!isSolanaKitAddress(candidate)) {
      throw new Error('[SATELLITE-SOLANA] Invalid Solana address for impersonated wallet.');
    }

    const encoded = addressEncoder.encode(toSolanaAddress(candidate));
    const publicKey = new Uint8Array(encoded);
    if (publicKey.length !== SOLANA_PUBLIC_KEY_BYTE_LENGTH) {
      throw new Error('[SATELLITE-SOLANA] Invalid Solana address for impersonated wallet.');
    }

    return { address: candidate, publicKey };
  }

  async #connect(input?: StandardConnectInput): Promise<StandardConnectOutput> {
    const simulatedError = resolveSimulatedError(
      this.#featureErrors.connectError,
      '[SATELLITE-SOLANA] Failed to connect.',
    );
    if (simulatedError) {
      throw simulatedError;
    }

    // Silent reconnects only return already-active accounts; never silently restore from storage
    if (input?.silent) {
      return { accounts: this.#accounts };
    }

    const { address, publicKey } = this.#resolveValidatedAddress();
    const account: WalletAccount = Object.freeze({
      address,
      publicKey,
      chains: Object.freeze([...this.chains]),
      features: Object.freeze([
        SOLANA_SIGN_MESSAGE_FEATURE,
        SOLANA_SIGN_TRANSACTION_FEATURE,
        SOLANA_SIGN_AND_SEND_TRANSACTION_FEATURE,
      ]),
      label: 'Impersonated (View-Only)',
      icon: this.icon,
    });

    this.#accounts = Object.freeze([account]);
    this.#emitChange({ accounts: this.#accounts });
    return { accounts: this.#accounts };
  }

  async #disconnect(): Promise<void> {
    const simulatedError = resolveSimulatedError(
      this.#featureErrors.disconnectError,
      '[SATELLITE-SOLANA] Failed to disconnect.',
    );
    if (simulatedError) {
      throw simulatedError;
    }

    if (this.#accounts.length > 0) {
      this.#accounts = Object.freeze([]);
      this.#emitChange({ accounts: this.#accounts });
    }
  }

  #on<E extends StandardEventsNames>(event: E, listener: StandardEventsListeners[E]): () => void {
    if (event !== 'change') {
      return () => undefined;
    }
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  }

  async #refuseSignMessage(): Promise<never> {
    const simulatedError = resolveSimulatedError(
      this.#featureErrors.signMessageError,
      '[SATELLITE-SOLANA] Failed to sign message.',
    );
    if (simulatedError) {
      throw simulatedError;
    }
    throw new ImpersonatedSolanaReadOnlyError(
      '[SATELLITE-SOLANA] Impersonated Solana wallet is view-only and cannot sign messages.',
    );
  }

  async #refuseSignTransaction(): Promise<never> {
    const simulatedError = resolveSimulatedError(
      this.#featureErrors.signTransactionError,
      '[SATELLITE-SOLANA] Failed to sign transaction.',
    );
    if (simulatedError) {
      throw simulatedError;
    }
    throw new ImpersonatedSolanaReadOnlyError(
      '[SATELLITE-SOLANA] Impersonated Solana wallet is view-only and cannot sign transactions.',
    );
  }

  async #refuseSignAndSendTransaction(): Promise<never> {
    const simulatedError = resolveSimulatedError(
      this.#featureErrors.signAndSendTransactionError,
      '[SATELLITE-SOLANA] Failed to sign and send transaction.',
    );
    if (simulatedError) {
      throw simulatedError;
    }
    throw new ImpersonatedSolanaReadOnlyError(
      '[SATELLITE-SOLANA] Impersonated Solana wallet is view-only and cannot sign or send transactions.',
    );
  }
}

impersonatedSolanaWallet.type = 'impersonated' as const;

/**
 * Creates a view-only Wallet Standard Solana wallet for impersonating any valid Solana Base58
 * address (mirroring `impersonated` in `@tuwaio/satellite-evm`).
 *
 * Register the returned wallet with {@link registerImpersonatedSolanaWallet} so
 * `getAvailableSolanaConnectors()` and {@link satelliteSolanaAdapter} discover it as
 * `"solana:impersonatedwallet"`. It is never reconnected automatically and refuses all signing
 * and transaction-sending requests.
 *
 * @param parameters - Optional wallet configuration and error simulation flags.
 * @returns A view-only {@link ImpersonatedSolanaWallet} instance.
 *
 * @example
 * ```ts
 * import { solanaImpersonatedHelpers } from '@tuwaio/orbit-core';
 * import { registerImpersonatedSolanaWallet } from '@tuwaio/satellite-solana';
 *
 * const unregister = registerImpersonatedSolanaWallet();
 * solanaImpersonatedHelpers.setImpersonated('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v');
 * ```
 * @internal
 */
export function impersonatedSolanaWallet(
  parameters: ImpersonatedSolanaWalletParameters = {},
): ImpersonatedSolanaWallet {
  return new ImpersonatedSolanaWallet(parameters);
}

/**
 * Registers a view-only Solana wallet with the Wallet Standard registry (`getWallets()` from `@wallet-standard/app`), so
 * that Satellite Connect, Pulsar, SNS lookups, balance queries and Nova Connect find it as any Solana wallet, with the
 * connector type `'solana:impersonatedwallet'`. It is for development and testing, as `impersonated` of
 * `@tuwaio/satellite-evm` is.
 *
 * It shows the account of the address set with `solanaImpersonatedHelpers.setImpersonated` of `@tuwaio/orbit-core`, else
 * that of the `address` option. It holds no key: every request to sign or to send is refused with an error whose `code` is
 * `'IMPERSONATED_SOLANA_READ_ONLY'`, it offers no sign-in, and it is never reconnected after a page load.
 *
 * On the server (no `window`) it registers nothing and returns a function that does nothing.
 *
 * @param parametersOrWallet - The options of the wallet.
 * @returns A function that disconnects the wallet and takes it out of the registry.
 *
 * @example
 * ```ts
 * import { solanaImpersonatedHelpers } from '@tuwaio/orbit-core';
 * import { registerImpersonatedSolanaWallet } from '@tuwaio/satellite-solana';
 *
 * const unregister = registerImpersonatedSolanaWallet();
 * solanaImpersonatedHelpers.setImpersonated('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v');
 * ```
 */
export function registerImpersonatedSolanaWallet(
  parametersOrWallet: ImpersonatedSolanaWalletParameters | ImpersonatedSolanaWallet = {},
): () => void {
  if (typeof window === 'undefined') {
    return () => undefined;
  }

  const wallet =
    parametersOrWallet instanceof ImpersonatedSolanaWallet
      ? parametersOrWallet
      : impersonatedSolanaWallet(parametersOrWallet);

  const unregister = getWallets().register(wallet);

  return () => {
    unregister();
    void wallet.features[StandardDisconnect].disconnect().catch(() => undefined);
  };
}
