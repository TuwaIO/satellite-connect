# ImpersonatedSolanaSignMessageFeature

> **ImpersonatedSolanaSignMessageFeature** = `object`

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:74](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L74)

Wallet Standard `solana:signMessage` feature that always refuses signing.

## Properties

### solana:signMessage

> `readonly` **solana:signMessage**: `object`

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:75](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L75)

#### signMessage

> `readonly` **signMessage**: (...`inputs`) => `Promise`\<`never`\>

##### Parameters

###### inputs

...readonly `unknown`[]

##### Returns

`Promise`\<`never`\>

#### version

> `readonly` **version**: `"1.0.0"`
