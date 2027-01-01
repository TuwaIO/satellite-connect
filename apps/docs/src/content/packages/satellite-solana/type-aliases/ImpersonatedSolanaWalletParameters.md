# ImpersonatedSolanaWalletParameters

> **ImpersonatedSolanaWalletParameters** = `object`

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:136](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L136)

Options of [registerImpersonatedSolanaWallet](/packages/satellite-solana/functions/registerImpersonatedSolanaWallet.md).

## Properties

### address?

> `optional` **address?**: `string`

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:141](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L141)

Optional Solana Base58 address to impersonate when none was set with `solanaImpersonatedHelpers` of
`@tuwaio/orbit-core`.

***

### chains?

> `optional` **chains?**: readonly `` `solana:${string}` ``[]

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:154](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L154)

Optional list of Solana Wallet Standard chain identifiers. Every entry must start with `'solana:'`.

***

### features?

> `optional` **features?**: `object`

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:160](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L160)

Simulated wallet errors (mirroring `ImpersonatedParameters['features']` in `@tuwaio/satellite-evm`).
`true` throws a default rejection error; an `Error` instance is thrown as is.
Signing and sending are always refused, also when set to `false` or omitted.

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

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:150](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L150)

Optional Wallet Standard icon data URI.

***

### name?

> `optional` **name?**: `string`

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:146](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L146)

Optional Wallet Standard display name. Defaults to `'Impersonated Connector'`, whose connector type is
`'solana:impersonatedwallet'`.
