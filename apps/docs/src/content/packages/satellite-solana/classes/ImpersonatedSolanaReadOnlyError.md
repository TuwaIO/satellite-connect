# ImpersonatedSolanaReadOnlyError

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:56](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L56)

Error thrown whenever a signing or transaction-sending operation is attempted on a view-only
[ImpersonatedSolanaWallet](/packages/satellite-solana/classes/ImpersonatedSolanaWallet.md).

## Extends

- `Error`

## Constructors

### Constructor

> **new ImpersonatedSolanaReadOnlyError**(`message`): `ImpersonatedSolanaReadOnlyError`

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:60](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L60)

#### Parameters

##### message

`string`

#### Returns

`ImpersonatedSolanaReadOnlyError`

#### Overrides

`Error.constructor`

## Properties

### code

> `readonly` **code**: `"IMPERSONATED_SOLANA_READ_ONLY"`

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:58](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L58)

Machine-readable error code identifying a view-only impersonated wallet refusal.
