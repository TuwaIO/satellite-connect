# ImpersonatedSolanaSignAndSendTransactionFeature

> **ImpersonatedSolanaSignAndSendTransactionFeature** = `object`

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:90](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L90)

Wallet Standard `solana:signAndSendTransaction` feature that always refuses signing and sending.

## Properties

### solana:signAndSendTransaction

> `readonly` **solana:signAndSendTransaction**: `object`

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:91](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L91)

#### signAndSendTransaction

> `readonly` **signAndSendTransaction**: (...`inputs`) => `Promise`\<`never`\>

##### Parameters

###### inputs

...readonly `unknown`[]

##### Returns

`Promise`\<`never`\>

#### supportedTransactionVersions

> `readonly` **supportedTransactionVersions**: readonly (`"legacy"` \| `0`)[]

#### version

> `readonly` **version**: `"1.0.0"`
