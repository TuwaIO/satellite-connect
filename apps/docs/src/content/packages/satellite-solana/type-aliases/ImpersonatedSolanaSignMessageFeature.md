# ImpersonatedSolanaSignMessageFeature

> **ImpersonatedSolanaSignMessageFeature** = `object`

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:69](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L69)

Wallet Standard `solana:signMessage` feature that always refuses signing.

## Properties

### solana:signMessage

> `readonly` **solana:signMessage**: `object`

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:70](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L70)

#### signMessage

> `readonly` **signMessage**: (...`inputs`) => `Promise`\<`never`\>

##### Parameters

###### inputs

...readonly `unknown`[]

##### Returns

`Promise`\<`never`\>

#### version

> `readonly` **version**: `"1.0.0"`
