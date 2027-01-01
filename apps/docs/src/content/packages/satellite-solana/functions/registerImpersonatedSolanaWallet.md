# registerImpersonatedSolanaWallet()

> **registerImpersonatedSolanaWallet**(`parametersOrWallet?`): () => `void`

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:463](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L463)

Registers a view-only Solana wallet with the Wallet Standard registry (`getWallets()` from `@wallet-standard/app`), so
that Satellite Connect, Pulsar, SNS lookups, balance queries and Nova Connect find it as any Solana wallet, with the
connector type `'solana:impersonatedwallet'`. It is for development and testing, as `impersonated` of
`@tuwaio/satellite-evm` is.

It shows the account of the address set with `solanaImpersonatedHelpers.setImpersonated` of `@tuwaio/orbit-core`, else
that of the `address` option. It holds no key: every request to sign or to send is refused with an error whose `code` is
`'IMPERSONATED_SOLANA_READ_ONLY'`, it offers no sign-in, and it is never reconnected after a page load.

On the server (no `window`) it registers nothing and returns a function that does nothing.

## Parameters

### parametersOrWallet?

[`ImpersonatedSolanaWalletParameters`](/packages/satellite-solana/type-aliases/ImpersonatedSolanaWalletParameters.md) \| `ImpersonatedSolanaWallet` = `{}`

The options of the wallet.

## Returns

A function that disconnects the wallet and takes it out of the registry.

() => `void`

## Example

```ts
import { solanaImpersonatedHelpers } from '@tuwaio/orbit-core';
import { registerImpersonatedSolanaWallet } from '@tuwaio/satellite-solana';

const unregister = registerImpersonatedSolanaWallet();
solanaImpersonatedHelpers.setImpersonated('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v');
```
