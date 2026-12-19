# ImpersonatedSolanaWalletParameters

> **ImpersonatedSolanaWalletParameters** = `object`

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:114](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L114)

Options of [ImpersonatedSolanaWallet](/packages/satellite-solana/classes/ImpersonatedSolanaWallet.md), [impersonatedSolanaWallet](/packages/satellite-solana/functions/impersonatedSolanaWallet.md), and
[registerImpersonatedSolanaWallet](/packages/satellite-solana/functions/registerImpersonatedSolanaWallet.md).

## Properties

### address?

> `optional` **address?**: `string`

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:119](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L119)

Optional Solana Base58 address to impersonate when `localStorage` does not hold a value under
[IMPERSONATED\_SOLANA\_ADDRESS\_STORAGE\_KEY](/packages/satellite-solana/variables/IMPERSONATED_SOLANA_ADDRESS_STORAGE_KEY.md).

***

### chains?

> `optional` **chains?**: readonly `` `solana:${string}` ``[]

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:132](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L132)

Optional list of Solana Wallet Standard chain identifiers. Every entry must start with `'solana:'`.

***

### features?

> `optional` **features?**: `object`

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:139](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L139)

Simulated wallet errors (mirroring `ImpersonatedParameters['features']` in `@tuwaio/satellite-evm`).
`true` throws a default rejection error; an `Error` instance is thrown as is.
Signing and sending features always refuse with [ImpersonatedSolanaReadOnlyError](/packages/satellite-solana/classes/ImpersonatedSolanaReadOnlyError.md) even
when set to `false` or omitted.

#### connectError?

> `optional` **connectError?**: `boolean` \| `Error`

Error thrown by `standard:connect`.

#### disconnectError?

> `optional` **disconnectError?**: `boolean` \| `Error`

Error thrown by `standard:disconnect`.

#### signAndSendTransactionError?

> `optional` **signAndSendTransactionError?**: `boolean` \| `Error`

Simulated error thrown by `solana:signAndSendTransaction`.

#### signMessageError?

> `optional` **signMessageError?**: `boolean` \| `Error`

Simulated error thrown by `solana:signMessage`.

#### signTransactionError?

> `optional` **signTransactionError?**: `boolean` \| `Error`

Simulated error thrown by `solana:signTransaction`.

***

### icon?

> `optional` **icon?**: `WalletIcon`

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:128](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L128)

Optional Wallet Standard icon data URI.

***

### name?

> `optional` **name?**: `string`

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:124](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L124)

Optional Wallet Standard display name. Defaults to [IMPERSONATED\_SOLANA\_WALLET\_NAME](/packages/satellite-solana/variables/IMPERSONATED_SOLANA_WALLET_NAME.md)
(`'Impersonated Connector'`), which maps to `'solana:impersonatedwallet'`.
