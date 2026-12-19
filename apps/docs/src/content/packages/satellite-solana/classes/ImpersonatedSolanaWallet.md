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

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:191](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L191)

#### Parameters

##### parameters?

[`ImpersonatedSolanaWalletParameters`](/packages/satellite-solana/type-aliases/ImpersonatedSolanaWalletParameters.md) = `{}`

#### Returns

`ImpersonatedSolanaWallet`

## Properties

### chains

> `readonly` **chains**: `IdentifierArray`

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:183](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L183)

Chains supported by the Wallet.

A **chain** is an IdentifierString which identifies a blockchain in a canonical, human-readable format.
[CAIP-2](https://github.com/ChainAgnostic/CAIPs/blob/master/CAIPs/caip-2.md) chain IDs are compatible with this,
but are not required to be used.

Each blockchain should define its own **chains** by extension of the Wallet Standard, using its own namespace.
The `standard` and `experimental` namespaces are reserved by the Wallet Standard.

The "@wallet-standard/features".EventsFeature \| \`standard:events\` feature should be used to notify the
app if the value changes.

#### Implementation of

`Wallet.chains`

***

### icon

> `readonly` **icon**: `` `data:image/svg+xml;base64,${string}` `` \| `` `data:image/webp;base64,${string}` `` \| `` `data:image/png;base64,${string}` `` \| `` `data:image/gif;base64,${string}` ``

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:182](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L182)

WalletIcon \| Icon of the Wallet. This may be displayed by the app.

Must be read-only, static, and canonically defined by the wallet extension or application.

#### Implementation of

`Wallet.icon`

***

### isReadOnly

> `readonly` **isReadOnly**: `true`

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:180](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L180)

***

### name

> `readonly` **name**: `string`

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:181](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L181)

Name of the Wallet. This may be displayed by the app.

Must be read-only, static, descriptive, unique, and canonically defined by the wallet extension or application.

#### Implementation of

`Wallet.name`

***

### version

> `readonly` **version**: `"1.0.0"`

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:179](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L179)

WalletVersion \| Version of the Wallet Standard implemented by the Wallet.

Must be read-only, static, and canonically defined by the Wallet Standard.

#### Implementation of

`Wallet.version`

## Accessors

### accounts

#### Get Signature

> **get** **accounts**(): readonly `WalletAccount`[]

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:234](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L234)

WalletAccount \| Accounts that the app is authorized to use.

This can be set by the Wallet so the app can use authorized accounts on the initial page load.

The "@wallet-standard/features".ConnectFeature \| \`standard:connect\` feature should be used to obtain
authorization to the accounts.

The "@wallet-standard/features".EventsFeature \| \`standard:events\` feature should be used to notify the
app if the value changes.

##### Returns

readonly `WalletAccount`[]

#### Implementation of

`Wallet.accounts`

***

### features

#### Get Signature

> **get** **features**(): [`ImpersonatedSolanaWalletFeatures`](/packages/satellite-solana/type-aliases/ImpersonatedSolanaWalletFeatures.md)

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:238](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L238)

Features supported by the Wallet.

A **feature name** is an IdentifierString which identifies a **feature** in a canonical, human-readable
format.

Each blockchain should define its own features by extension of the Wallet Standard.

The `standard` and `experimental` namespaces are reserved by the Wallet Standard.

A **feature** may have any type. It may be a single method or value, or a collection of them.

A **conventional feature** has the following structure:

```ts
 export type ExperimentalEncryptFeature = {
     // Name of the feature.
     'experimental:encrypt': {
         // Version of the feature.
         version: '1.0.0';
         // Properties of the feature.
         ciphers: readonly 'x25519-xsalsa20-poly1305'[];
         // Methods of the feature.
         encrypt (data: Uint8Array): Promise<Uint8Array>;
     };
 };
```

The "@wallet-standard/features".EventsFeature \| \`standard:events\` feature should be used to notify the
app if the value changes.

##### Returns

[`ImpersonatedSolanaWalletFeatures`](/packages/satellite-solana/type-aliases/ImpersonatedSolanaWalletFeatures.md)

#### Implementation of

`Wallet.features`

## Methods

### setAddress()

> **setAddress**(`address`): `void`

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:246](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L246)

Updates or clears the fallback in-memory Solana address used when `localStorage` has no
impersonated Solana address set.

#### Parameters

##### address

`string` \| `null` \| `undefined`

#### Returns

`void`
