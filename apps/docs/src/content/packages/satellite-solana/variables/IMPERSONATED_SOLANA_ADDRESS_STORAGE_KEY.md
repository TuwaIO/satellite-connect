# IMPERSONATED\_SOLANA\_ADDRESS\_STORAGE\_KEY

> `const` **IMPERSONATED\_SOLANA\_ADDRESS\_STORAGE\_KEY**: `"satellite-connect:impersonatedSolanaAddress"` = `'satellite-connect:impersonatedSolanaAddress'`

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:22](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L22)

Local storage key used to pass a Solana address to [ImpersonatedSolanaWallet](/packages/satellite-solana/classes/ImpersonatedSolanaWallet.md).
Matches `IMPERSONATED_SOLANA_ADDRESS_STORAGE_KEY` from `@tuwaio/orbit-core` and is kept
separate from the EVM impersonated address key (`'satellite-connect:impersonatedAddress'`).
