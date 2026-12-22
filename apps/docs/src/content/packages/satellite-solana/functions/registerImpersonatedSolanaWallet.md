# registerImpersonatedSolanaWallet()

> **registerImpersonatedSolanaWallet**(`parametersOrWallet?`): () => `void`

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:433](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L433)

Registers a view-only [ImpersonatedSolanaWallet](/packages/satellite-solana/classes/ImpersonatedSolanaWallet.md) with the Wallet Standard registry
(`getWallets()` from `@wallet-standard/app`) so Satellite Connect, Pulsar, SNS lookups,
balance queries, and Nova Connect discover it as a standard Solana wallet.

Safe to call in SSR environments: when `window` is undefined, registers nothing and returns
a no-op cleanup function.

## Parameters

### parametersOrWallet?

[`ImpersonatedSolanaWalletParameters`](/packages/satellite-solana/type-aliases/ImpersonatedSolanaWalletParameters.md) \| [`ImpersonatedSolanaWallet`](/packages/satellite-solana/classes/ImpersonatedSolanaWallet.md) = `{}`

Either options for [impersonatedSolanaWallet](/packages/satellite-solana/functions/impersonatedSolanaWallet.md) or an existing
[ImpersonatedSolanaWallet](/packages/satellite-solana/classes/ImpersonatedSolanaWallet.md) instance.

## Returns

An `unregister` cleanup function that disconnects and removes the wallet from the
Wallet Standard registry.

() => `void`
