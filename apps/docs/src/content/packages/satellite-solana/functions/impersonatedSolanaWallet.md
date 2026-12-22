# impersonatedSolanaWallet()

> **impersonatedSolanaWallet**(`parameters?`): [`ImpersonatedSolanaWallet`](/packages/satellite-solana/classes/ImpersonatedSolanaWallet.md)

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:414](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L414)

Creates a view-only Wallet Standard Solana wallet for impersonating any valid Solana Base58
address (mirroring `impersonated` in `@tuwaio/satellite-evm`).

Register the returned wallet with [registerImpersonatedSolanaWallet](/packages/satellite-solana/functions/registerImpersonatedSolanaWallet.md) so
`getAvailableSolanaConnectors()` and [satelliteSolanaAdapter](/packages/satellite-solana/functions/satelliteSolanaAdapter.md) discover it as
`"solana:impersonatedwallet"`. It is never reconnected automatically and refuses all signing
and transaction-sending requests.

## Parameters

### parameters?

[`ImpersonatedSolanaWalletParameters`](/packages/satellite-solana/type-aliases/ImpersonatedSolanaWalletParameters.md) = `{}`

Optional wallet configuration and error simulation flags.

## Returns

[`ImpersonatedSolanaWallet`](/packages/satellite-solana/classes/ImpersonatedSolanaWallet.md)

A view-only [ImpersonatedSolanaWallet](/packages/satellite-solana/classes/ImpersonatedSolanaWallet.md) instance.

## Example

```ts
import { solanaImpersonatedHelpers } from '@tuwaio/orbit-core';
import { registerImpersonatedSolanaWallet } from '@tuwaio/satellite-solana';

const unregister = registerImpersonatedSolanaWallet();
solanaImpersonatedHelpers.setImpersonated('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v');
```
