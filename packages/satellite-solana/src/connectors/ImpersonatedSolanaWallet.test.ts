import { address as toSolanaAddress, getAddressEncoder } from '@solana/kit';
import { getConnectorTypeFromName, OrbitAdapter } from '@tuwaio/orbit-core';
import { createSolanaTransactionSendingSigner, getAvailableSolanaConnectors } from '@tuwaio/orbit-solana';
import { StandardConnect, StandardDisconnect, StandardEvents } from '@wallet-standard/features';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { satelliteSolanaAdapter } from '../adapters/solanaAdapter';
import type { SolanaConnection } from '../types';
import {
  IMPERSONATED_SOLANA_ADDRESS_STORAGE_KEY,
  IMPERSONATED_SOLANA_WALLET_CHAINS,
  IMPERSONATED_SOLANA_WALLET_ICON,
  IMPERSONATED_SOLANA_WALLET_NAME,
  ImpersonatedSolanaReadOnlyError,
  ImpersonatedSolanaWallet,
  impersonatedSolanaWallet,
  registerImpersonatedSolanaWallet,
} from './ImpersonatedSolanaWallet';

const VALID_SOLANA_ADDRESS = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const SECOND_SOLANA_ADDRESS = 'So11111111111111111111111111111111111111112';
const VALID_EVM_ADDRESS = '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045';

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

describe('ImpersonatedSolanaWallet', () => {
  let localStorageMock: Storage;
  const cleanups: (() => void)[] = [];

  beforeEach(() => {
    localStorageMock = createMemoryStorage();
    vi.stubGlobal('window', {
      localStorage: localStorageMock,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    });
  });

  afterEach(() => {
    while (cleanups.length > 0) {
      cleanups.pop()?.();
    }
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('exposes standard metadata, read-only marker, and canonical connector type', () => {
    const wallet = impersonatedSolanaWallet();

    expect(wallet).toBeInstanceOf(ImpersonatedSolanaWallet);
    expect(impersonatedSolanaWallet.type).toBe('impersonated');
    expect(wallet.version).toBe('1.0.0');
    expect(wallet.isReadOnly).toBe(true);
    expect(wallet.name).toBe(IMPERSONATED_SOLANA_WALLET_NAME);
    expect(wallet.chains).toEqual(IMPERSONATED_SOLANA_WALLET_CHAINS);
    expect(wallet.accounts).toEqual([]);
    expect(getConnectorTypeFromName(OrbitAdapter.SOLANA, wallet.name)).toBe('solana:impersonatedwallet');

    // SIWS and off-chain signing features must be absent
    const featuresRecord = wallet.features as Record<string, unknown>;
    expect(featuresRecord['solana:signIn']).toBeUndefined();
    expect(featuresRecord['solana:signOffchainMessage']).toBeUndefined();
  });

  it('uses the canonical 16x16 TUWA orange pixel mask SVG with fixed colors as the default icon', async () => {
    const prefix = 'data:image/svg+xml;base64,';
    expect(IMPERSONATED_SOLANA_WALLET_ICON.startsWith(prefix)).toBe(true);

    const decodedSvg = Buffer.from(IMPERSONATED_SOLANA_WALLET_ICON.slice(prefix.length), 'base64').toString('utf8');
    const canonicalSvg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect width="16" height="16" fill="#f05a14"/><path fill="#e34f0d" d="M0 1h16v1H0zM0 3h16v1H0zM0 5h16v1H0zM0 7h16v1H0zM0 9h16v1H0zM0 11h16v1H0zM0 13h16v1H0zM0 15h16v1H0z"/><path fill="#f2f1ee" d="M1 5h2v1h-2zM13 5h2v1h-2zM1 6h4v1h-4zM11 6h4v1h-4zM1 7h14v1h-14zM0 8h3v1h-3zM6 8h4v1h-4zM13 8h3v1h-3zM0 9h4v1h-4zM6 9h4v1h-4zM12 9h4v1h-4zM1 10h6v1h-6zM9 10h6v1h-6zM2 11h4v1h-4zM10 11h4v1h-4zM3 12h2v1h-2zM11 12h2v1h-2z"/><path fill="#101014" d="M4 8h2v2h-2zM10 8h2v2h-2z"/><path fill="#ffc9ad" d="M3 8h1v1h-1zM12 8h1v1h-1z"/></svg>';

    expect(decodedSvg).toBe(canonicalSvg);
    expect(decodedSvg).toContain('viewBox="0 0 16 16"');
    expect(decodedSvg).toContain('shape-rendering="crispEdges"');
    expect(decodedSvg).toContain('#f05a14');
    expect(decodedSvg).toContain('#e34f0d');
    expect(decodedSvg).toContain('#f2f1ee');
    expect(decodedSvg).toContain('#101014');
    expect(decodedSvg).toContain('#ffc9ad');
    expect(decodedSvg).not.toContain('currentColor');
    expect(decodedSvg).not.toContain('<circle');

    const wallet = impersonatedSolanaWallet({ address: VALID_SOLANA_ADDRESS });
    expect(wallet.icon).toBe(IMPERSONATED_SOLANA_WALLET_ICON);

    const { accounts } = await wallet.features[StandardConnect].connect();
    expect(accounts[0].icon).toBe(IMPERSONATED_SOLANA_WALLET_ICON);
  });

  it('rejects non-Solana chain configurations', () => {
    expect(() => impersonatedSolanaWallet({ chains: ['eip155:1' as unknown as `solana:${string}`] })).toThrow(
      'Every chain of ImpersonatedSolanaWallet must use the "solana:" namespace.',
    );
    expect(() => impersonatedSolanaWallet({ chains: [] })).toThrow(
      'Every chain of ImpersonatedSolanaWallet must use the "solana:" namespace.',
    );
  });

  it('connects an explicitly passed Solana address and exposes a valid 32-byte publicKey', async () => {
    const wallet = impersonatedSolanaWallet({ address: VALID_SOLANA_ADDRESS });
    const onChange = vi.fn();
    const off = wallet.features[StandardEvents].on('change', onChange);

    const { accounts } = await wallet.features[StandardConnect].connect();
    expect(accounts).toHaveLength(1);
    expect(accounts[0].address).toBe(VALID_SOLANA_ADDRESS);
    expect(accounts[0].publicKey).toBeInstanceOf(Uint8Array);
    expect(accounts[0].publicKey).toHaveLength(32);

    const expectedBytes = new Uint8Array(getAddressEncoder().encode(toSolanaAddress(VALID_SOLANA_ADDRESS)));
    expect(Array.from(accounts[0].publicKey)).toEqual(Array.from(expectedBytes));
    expect(accounts[0].chains).toEqual(IMPERSONATED_SOLANA_WALLET_CHAINS);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({ accounts: wallet.accounts });

    await wallet.features[StandardDisconnect].disconnect();
    expect(wallet.accounts).toEqual([]);
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onChange).toHaveBeenLastCalledWith({ accounts: [] });

    off();
    await wallet.features[StandardConnect].connect();
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('reads the Solana impersonated address from dedicated storage without colliding with EVM storage', async () => {
    // EVM key must be ignored completely
    localStorageMock.setItem('satellite-connect:impersonatedAddress', VALID_EVM_ADDRESS);
    const wallet = impersonatedSolanaWallet();

    await expect(wallet.features[StandardConnect].connect()).rejects.toThrow(
      '[SATELLITE-SOLANA] No impersonated Solana address is configured.',
    );

    localStorageMock.setItem(IMPERSONATED_SOLANA_ADDRESS_STORAGE_KEY, `  ${VALID_SOLANA_ADDRESS}  `);
    const { accounts } = await wallet.features[StandardConnect].connect();
    expect(accounts[0].address).toBe(VALID_SOLANA_ADDRESS);
    expect(accounts[0].publicKey).toHaveLength(32);

    // Updating storage updates the connected account on the next connect
    localStorageMock.setItem(IMPERSONATED_SOLANA_ADDRESS_STORAGE_KEY, SECOND_SOLANA_ADDRESS);
    const next = await wallet.features[StandardConnect].connect();
    expect(next.accounts[0].address).toBe(SECOND_SOLANA_ADDRESS);
  });

  it('supports updating the in-memory address via setAddress', async () => {
    const wallet = impersonatedSolanaWallet();
    wallet.setAddress(SECOND_SOLANA_ADDRESS);

    const { accounts } = await wallet.features[StandardConnect].connect();
    expect(accounts[0].address).toBe(SECOND_SOLANA_ADDRESS);

    wallet.setAddress(null);
    await expect(wallet.features[StandardConnect].connect()).rejects.toThrow(
      '[SATELLITE-SOLANA] No impersonated Solana address is configured.',
    );
  });

  it('rejects EVM addresses and invalid Solana strings on connect', async () => {
    for (const invalid of [VALID_EVM_ADDRESS, 'z'.repeat(44), '2'.repeat(32), 'not-a-solana-address', '0OIl']) {
      const wallet = impersonatedSolanaWallet({ address: invalid });
      await expect(wallet.features[StandardConnect].connect()).rejects.toThrow(
        '[SATELLITE-SOLANA] Invalid Solana address for impersonated wallet.',
      );
      expect(wallet.accounts).toEqual([]);
    }

    // Corrupted storage value must also be rejected rather than falling back silently
    localStorageMock.setItem(IMPERSONATED_SOLANA_ADDRESS_STORAGE_KEY, VALID_EVM_ADDRESS);
    const walletWithFallback = impersonatedSolanaWallet({ address: VALID_SOLANA_ADDRESS });
    await expect(walletWithFallback.features[StandardConnect].connect()).rejects.toThrow(
      '[SATELLITE-SOLANA] Invalid Solana address for impersonated wallet.',
    );
  });

  it('returns empty accounts on silent connect when disconnected and active accounts when connected', async () => {
    localStorageMock.setItem(IMPERSONATED_SOLANA_ADDRESS_STORAGE_KEY, VALID_SOLANA_ADDRESS);
    const wallet = impersonatedSolanaWallet();

    const silentBefore = await wallet.features[StandardConnect].connect({ silent: true });
    expect(silentBefore.accounts).toEqual([]);
    expect(wallet.accounts).toEqual([]);

    await wallet.features[StandardConnect].connect();
    const silentAfter = await wallet.features[StandardConnect].connect({ silent: true });
    expect(silentAfter.accounts).toHaveLength(1);
    expect(silentAfter.accounts[0].address).toBe(VALID_SOLANA_ADDRESS);
  });

  it('unconditionally refuses signMessage, signTransaction, and signAndSendTransaction with view-only errors', async () => {
    // Even with all simulated error flags explicitly set to false, signing and sending MUST still refuse
    const wallet = impersonatedSolanaWallet({
      address: VALID_SOLANA_ADDRESS,
      features: {
        signMessageError: false,
        signTransactionError: false,
        signAndSendTransactionError: false,
      },
    });
    const { accounts } = await wallet.features[StandardConnect].connect();
    const [account] = accounts;

    await expect(
      wallet.features['solana:signMessage'].signMessage({
        account,
        message: new Uint8Array([1, 2, 3]),
      }),
    ).rejects.toThrow(ImpersonatedSolanaReadOnlyError);
    await expect(
      wallet.features['solana:signMessage'].signMessage({
        account,
        message: new Uint8Array([1, 2, 3]),
      }),
    ).rejects.toThrow('Impersonated Solana wallet is view-only and cannot sign messages.');

    await expect(
      wallet.features['solana:signTransaction'].signTransaction({
        account,
        transaction: new Uint8Array([1, 2, 3]),
      }),
    ).rejects.toThrow(ImpersonatedSolanaReadOnlyError);
    await expect(
      wallet.features['solana:signTransaction'].signTransaction({
        account,
        transaction: new Uint8Array([1, 2, 3]),
      }),
    ).rejects.toThrow('Impersonated Solana wallet is view-only and cannot sign transactions.');

    await expect(
      wallet.features['solana:signAndSendTransaction'].signAndSendTransaction({
        account,
        chain: 'solana:mainnet',
        transaction: new Uint8Array([1, 2, 3]),
      }),
    ).rejects.toThrow(ImpersonatedSolanaReadOnlyError);
    await expect(
      wallet.features['solana:signAndSendTransaction'].signAndSendTransaction({
        account,
        chain: 'solana:mainnet',
        transaction: new Uint8Array([1, 2, 3]),
      }),
    ).rejects.toThrow('Impersonated Solana wallet is view-only and cannot sign or send transactions.');
  });

  it('supports simulated errors via the features option', async () => {
    const customConnectError = new Error('Custom connect rejected');
    const customDisconnectError = new Error('Custom disconnect failed');
    const customSignMessageError = new Error('Custom sign message rejected');
    const customSignTxError = new Error('Custom sign tx rejected');
    const customSendTxError = new Error('Custom send tx rejected');

    const boolWallet = impersonatedSolanaWallet({
      address: VALID_SOLANA_ADDRESS,
      features: {
        connectError: true,
        disconnectError: true,
        signMessageError: true,
        signTransactionError: true,
        signAndSendTransactionError: true,
      },
    });

    await expect(boolWallet.features[StandardConnect].connect()).rejects.toThrow('Failed to connect.');
    await expect(boolWallet.features[StandardDisconnect].disconnect()).rejects.toThrow('Failed to disconnect.');
    await expect(boolWallet.features['solana:signMessage'].signMessage()).rejects.toThrow('Failed to sign message.');
    await expect(boolWallet.features['solana:signTransaction'].signTransaction()).rejects.toThrow(
      'Failed to sign transaction.',
    );
    await expect(boolWallet.features['solana:signAndSendTransaction'].signAndSendTransaction()).rejects.toThrow(
      'Failed to sign and send transaction.',
    );

    const customWallet = impersonatedSolanaWallet({
      address: VALID_SOLANA_ADDRESS,
      features: {
        connectError: customConnectError,
        disconnectError: customDisconnectError,
        signMessageError: customSignMessageError,
        signTransactionError: customSignTxError,
        signAndSendTransactionError: customSendTxError,
      },
    });

    await expect(customWallet.features[StandardConnect].connect()).rejects.toBe(customConnectError);
    await expect(customWallet.features[StandardDisconnect].disconnect()).rejects.toBe(customDisconnectError);
    await expect(customWallet.features['solana:signMessage'].signMessage()).rejects.toBe(customSignMessageError);
    await expect(customWallet.features['solana:signTransaction'].signTransaction()).rejects.toBe(customSignTxError);
    await expect(customWallet.features['solana:signAndSendTransaction'].signAndSendTransaction()).rejects.toBe(
      customSendTxError,
    );
  });

  it('integrates end-to-end with Wallet Standard registry, satelliteSolanaAdapter, SIWX signMessage, and transaction sending signer', async () => {
    localStorageMock.setItem(IMPERSONATED_SOLANA_ADDRESS_STORAGE_KEY, VALID_SOLANA_ADDRESS);
    const unregister = registerImpersonatedSolanaWallet();
    cleanups.push(unregister);

    const available = getAvailableSolanaConnectors();
    expect(available.some((w) => w.name === IMPERSONATED_SOLANA_WALLET_NAME)).toBe(true);

    const adapter = satelliteSolanaAdapter({
      rpcUrls: {
        mainnet: 'https://api.mainnet-beta.solana.com',
        devnet: 'https://api.devnet.solana.com',
      },
    });

    // Reconnect before connecting must return undefined (silent connect yields no accounts)
    expect(
      await adapter.reconnect?.({ connectorType: 'solana:impersonatedwallet', chainId: 'mainnet' }),
    ).toBeUndefined();

    // Connect as a normal Solana wallet
    const connection = (await adapter.connect({
      connectorType: 'solana:impersonatedwallet',
      chainId: 'solana:devnet',
    })) as SolanaConnection;

    expect(connection.connectorType).toBe('solana:impersonatedwallet');
    expect(connection.address).toBe(VALID_SOLANA_ADDRESS);
    expect(connection.chainId).toBe('devnet');
    expect(connection.isConnected).toBe(true);
    expect(connection.connectedAccount?.address).toBe(VALID_SOLANA_ADDRESS);
    expect(connection.connectedAccount?.publicKey).toHaveLength(32);

    // SIWX signMessage must refuse immediately with a clear view-only error
    await expect(connection.signMessage?.('Sign in to App')).rejects.toThrow(
      'Impersonated Solana wallet is view-only and cannot sign messages.',
    );

    // Kit TransactionSendingSigner must refuse immediately with a clear view-only error
    const txSigner = createSolanaTransactionSendingSigner(connection.connectedAccount!, 'devnet');
    expect(txSigner.address).toBe(VALID_SOLANA_ADDRESS);
    await expect(
      txSigner.signAndSendTransactions([
        {
          messageBytes: new Uint8Array([0]),
          signatures: { [toSolanaAddress(VALID_SOLANA_ADDRESS)]: null },
        } as any,
      ]),
    ).rejects.toThrow('Impersonated Solana wallet is view-only and cannot sign or send transactions.');

    // Disconnect cleanly
    await adapter.disconnect(connection);
    expect(await adapter.getLiveConnections?.()).toEqual([]);

    // Unregister removes it from available Solana connectors
    unregister();
    expect(getAvailableSolanaConnectors().some((w) => w.name === IMPERSONATED_SOLANA_WALLET_NAME)).toBe(false);
  });

  it('is a no-op during SSR when window is undefined', () => {
    vi.stubGlobal('window', undefined);
    const unregister = registerImpersonatedSolanaWallet({ address: VALID_SOLANA_ADDRESS });
    expect(typeof unregister).toBe('function');
    expect(getAvailableSolanaConnectors().some((w) => w.name === IMPERSONATED_SOLANA_WALLET_NAME)).toBe(false);
    expect(() => unregister()).not.toThrow();
  });
});
