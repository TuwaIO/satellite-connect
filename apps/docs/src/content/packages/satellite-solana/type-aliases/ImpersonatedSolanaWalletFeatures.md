# ImpersonatedSolanaWalletFeatures

> **ImpersonatedSolanaWalletFeatures** = `StandardConnectFeature` & `StandardDisconnectFeature` & `StandardEventsFeature` & [`ImpersonatedSolanaSignMessageFeature`](/packages/satellite-solana/type-aliases/ImpersonatedSolanaSignMessageFeature.md) & [`ImpersonatedSolanaSignTransactionFeature`](/packages/satellite-solana/type-aliases/ImpersonatedSolanaSignTransactionFeature.md) & [`ImpersonatedSolanaSignAndSendTransactionFeature`](/packages/satellite-solana/type-aliases/ImpersonatedSolanaSignAndSendTransactionFeature.md)

Defined in: [satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts:103](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-solana/src/connectors/ImpersonatedSolanaWallet.ts#L103)

Complete set of Wallet Standard features exposed by [ImpersonatedSolanaWallet](/packages/satellite-solana/classes/ImpersonatedSolanaWallet.md).
`solana:signIn` and `solana:signOffchainMessage` are intentionally absent; every signing and
sending feature unconditionally rejects with a view-only error.
