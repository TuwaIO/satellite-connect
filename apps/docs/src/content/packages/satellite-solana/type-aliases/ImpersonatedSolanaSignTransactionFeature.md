# ImpersonatedSolanaSignTransactionFeature

> **ImpersonatedSolanaSignTransactionFeature** = `object`

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:84](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L84)

Wallet Standard `solana:signTransaction` feature that always refuses signing.

## Properties

### solana:signTransaction

> `readonly` **solana:signTransaction**: `object`

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:85](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L85)

#### signTransaction

> `readonly` **signTransaction**: (...`inputs`) => `Promise`\<`never`\>

##### Parameters

###### inputs

...readonly `unknown`[]

##### Returns

`Promise`\<`never`\>

#### supportedTransactionVersions

> `readonly` **supportedTransactionVersions**: readonly (`"legacy"` \| `0`)[]

#### version

> `readonly` **version**: `"1.0.0"`
