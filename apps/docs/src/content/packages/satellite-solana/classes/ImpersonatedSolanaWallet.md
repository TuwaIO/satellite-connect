# ImpersonatedSolanaWallet

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:178](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L178)

View-only Wallet Standard wallet for impersonating any valid Solana Base58 public key.

Security invariants:
- Never generates, stores, or accesses any secret key material.
- Validates every address as a canonical 32-byte Base58 Solana public key using `@solana/kit`
  and exposes the decoded 32-byte `publicKey` on its `WalletAccount`.
- Never signs messages or transactions and never submits transactions: `solana:signMessage`,
  `solana:signTransaction`, and `solana:signAndSendTransaction` always reject immediately with
  [ImpersonatedSolanaReadOnlyError](/packages/satellite-solana/classes/ImpersonatedSolanaReadOnlyError.md) (or a configured simulated error). `solana:signIn`
  and `solana:signOffchainMessage` are absent, so SIWX sign-in is unavailable.

## Implements

- `Wallet`

## Constructors

### Constructor

> **new ImpersonatedSolanaWallet**(`parameters?`): `ImpersonatedSolanaWallet`

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:196](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L196)

#### Parameters

##### parameters?

[`ImpersonatedSolanaWalletParameters`](/packages/satellite-solana/type-aliases/ImpersonatedSolanaWalletParameters.md) = `{}`

#### Returns

`ImpersonatedSolanaWallet`

## Properties

### chains

> `readonly` **chains**: `IdentifierArray`

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:188](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L188)

The Solana chains the wallet offers, such as `solana:mainnet`.

#### Implementation of

`Wallet.chains`

***

### icon

> `readonly` **icon**: `` `data:image/svg+xml;base64,${string}` `` \| `` `data:image/webp;base64,${string}` `` \| `` `data:image/png;base64,${string}` `` \| `` `data:image/gif;base64,${string}` ``

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:186](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L186)

The icon in wallet lists, a data URI.

#### Implementation of

`Wallet.icon`

***

### isReadOnly

> `readonly` **isReadOnly**: `true`

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:182](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L182)

Always `true`: the wallet signs and sends nothing.

***

### name

> `readonly` **name**: `string`

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:184](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L184)

The name in wallet lists, from which the connector type is made.

#### Implementation of

`Wallet.name`

***

### version

> `readonly` **version**: `"1.0.0"`

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:180](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L180)

The version of the Wallet Standard the wallet implements.

#### Implementation of

`Wallet.version`

## Accessors

### accounts

#### Get Signature

> **get** **accounts**(): readonly `WalletAccount`[]

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:240](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L240)

The impersonated account while the wallet is connected, otherwise empty. `standard:events` reports a change.

##### Returns

readonly `WalletAccount`[]

#### Implementation of

`Wallet.accounts`

***

### features

#### Get Signature

> **get** **features**(): [`ImpersonatedSolanaWalletFeatures`](/packages/satellite-solana/type-aliases/ImpersonatedSolanaWalletFeatures.md)

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:245](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L245)

The features of the wallet: connecting, disconnecting and events work, signing and sending always refuse.

##### Returns

[`ImpersonatedSolanaWalletFeatures`](/packages/satellite-solana/type-aliases/ImpersonatedSolanaWalletFeatures.md)

#### Implementation of

`Wallet.features`

## Methods

### setAddress()

> **setAddress**(`address`): `void`

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:253](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L253)

Updates or clears the fallback in-memory Solana address used when `localStorage` has no
impersonated Solana address set.

#### Parameters

##### address

`string` \| `null` \| `undefined`

#### Returns

`void`
