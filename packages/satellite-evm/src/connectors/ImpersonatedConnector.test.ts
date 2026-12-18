import { impersonatedHelpers } from '@tuwaio/orbit-core';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { impersonated, safeSdkOptions } from './index';

vi.mock('@tuwaio/orbit-core', () => ({
  impersonatedHelpers: {
    getImpersonated: vi.fn(),
  },
}));

describe('ImpersonatedConnector & safeSdkOptions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('exports valid safeSdkOptions', () => {
    expect(safeSdkOptions.allowedDomains).toHaveLength(3);
    expect(safeSdkOptions.debug).toBe(false);
  });

  it('allows only Safe{Wallet} origins in safeSdkOptions', () => {
    const isAllowed = (origin: string) => safeSdkOptions.allowedDomains.some((domain) => domain.test(origin));

    expect(isAllowed('https://app.safe.global')).toBe(true);
    expect(isAllowed('https://gnosis-safe.io')).toBe(true);
    expect(isAllowed('https://metissafe.tech')).toBe(true);
    expect(isAllowed('https://evilgnosis-safe.io')).toBe(false);
    expect(isAllowed('https://app-safe.global')).toBe(false);
    expect(isAllowed('https://evilapp.safe.global.example.com')).toBe(false);
    expect(isAllowed('http://app.safe.global')).toBe(false);
  });

  it('creates an impersonated connector with correct metadata', () => {
    const connectorFn = impersonated({});
    const mockEmitter = { emit: vi.fn(), on: vi.fn() };
    const mockConfig = {
      chains: [{ id: 1, name: 'Mainnet', rpcUrls: { default: { http: ['https://rpc'] } } }],
      emitter: mockEmitter,
    } as any;

    const connector = connectorFn(mockConfig);

    expect(connector.id).toBe('impersonated');
    expect(connector.name).toBe('Impersonated Connector');
    expect(connector.type).toBe('impersonated');
  });

  it('handles connect and disconnect lifecycle', async () => {
    vi.mocked(impersonatedHelpers.getImpersonated).mockReturnValue('0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045');

    const connectorFn = impersonated({});
    const mockEmitter = { emit: vi.fn(), on: vi.fn() };
    const mockConfig = {
      chains: [{ id: 1, name: 'Mainnet', rpcUrls: { default: { http: ['https://rpc'] } } }],
      emitter: mockEmitter,
    } as any;

    const connector = connectorFn(mockConfig);
    await connector.setup?.();

    const connectResult = await connector.connect();
    expect(connectResult.chainId).toBe(1);

    const isAuth = await connector.isAuthorized();
    expect(isAuth).toBe(true);

    const accounts = await connector.getAccounts();
    expect(accounts[0].toLowerCase()).toBe('0xd8da6bf26964af9d7eed9e03e53415d37aa96045');

    await connector.disconnect();
    const isAuthAfterDisconnect = await connector.isAuthorized();
    expect(isAuthAfterDisconnect).toBe(false);
  });

  it('throws connect error when connectError feature flag is enabled', async () => {
    const connectorFn = impersonated({
      features: {
        connectError: true,
      },
    });

    const mockConfig = {
      chains: [{ id: 1, name: 'Mainnet', rpcUrls: { default: { http: ['https://rpc'] } } }],
      emitter: { emit: vi.fn() },
    } as any;

    const connector = connectorFn(mockConfig);
    await expect(connector.connect()).rejects.toThrow('Failed to connect.');
  });

  it('rejects Solana addresses and malformed strings from impersonated storage', async () => {
    const mockConfig = {
      chains: [{ id: 1, name: 'Mainnet', rpcUrls: { default: { http: ['https://rpc'] } } }],
      emitter: { emit: vi.fn(), on: vi.fn() },
    } as any;
    const connector = impersonated({})(mockConfig);
    await connector.setup?.();

    for (const invalid of ['EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', 'not-an-address', '0x123', '   ', '']) {
      vi.mocked(impersonatedHelpers.getImpersonated).mockReturnValue(invalid);
      const provider = await connector.getProvider();
      const accounts = await provider.request({ method: 'eth_accounts' });
      expect(accounts).toEqual([]);
    }

    vi.mocked(impersonatedHelpers.getImpersonated).mockReturnValue('  0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045  ');
    const provider = await connector.getProvider();
    expect(await provider.request({ method: 'eth_accounts' })).toEqual(['0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045']);
  });
});
