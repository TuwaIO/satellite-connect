# EVMConnection

Defined in: [satellite-evm/src/types.ts:11](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-evm/src/types.ts#L11)

An EVM connection in the Satellite Connect store: `BaseConnector` from `@tuwaio/satellite-core` plus the wagmi
connector of the wallet. `chainId` is a numeric chain ID and `signMessage` signs with wagmi's `signMessage`.

## Extends

- [`BaseConnector`](/packages/satellite-core/interfaces/BaseConnector.md)

## Properties

### address

> **address**: `string`

Defined in: [satellite-core/src/types.ts:13](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-core/src/types.ts#L13)

Connected account: a `0x` address for EVM, a base58 address for Solana.

#### Inherited from

[`BaseConnector`](/packages/satellite-core/interfaces/BaseConnector.md).[`address`](/packages/satellite-core/interfaces/BaseConnector.md#address)

***

### chainId

> **chainId**: `string` \| `number`

Defined in: [satellite-core/src/types.ts:20](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-core/src/types.ts#L20)

Chain the wallet is connected to: a numeric chain ID for EVM (for example `1`), a cluster moniker for Solana
(for example `"devnet"` or `"mainnet"`). Wallet Standard calls take the Solana cluster as `solana:${chainId}`;
where a chain must be identified (SIWX messages, transaction records, APIs), use its CAIP-2 chain ID with the
genesis hash, `getSolanaChainId(chainId)` from `@tuwaio/orbit-core`.

#### Inherited from

[`BaseConnector`](/packages/satellite-core/interfaces/BaseConnector.md).[`chainId`](/packages/satellite-core/interfaces/BaseConnector.md#chainid)

***

### connector?

> `optional` **connector?**: [`ConnectorEVM`](/packages/satellite-evm/type-aliases/ConnectorEVM.md)

Defined in: [satellite-evm/src/types.ts:13](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-evm/src/types.ts#L13)

The wagmi connector of the connected wallet.

***

### connectorType

> **connectorType**: `` `evm:${string}` `` \| `` `solana:${string}` `` \| `` `starknet:${string}` ``

Defined in: [satellite-core/src/types.ts:11](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-core/src/types.ts#L11)

Connector identifier in the form `"<adapter>:<wallet>"`, for example `"evm:metamask"` or `"solana:phantom"`.

#### Inherited from

[`BaseConnector`](/packages/satellite-core/interfaces/BaseConnector.md).[`connectorType`](/packages/satellite-core/interfaces/BaseConnector.md#connectortype)

***

### icon?

> `optional` **icon?**: `string`

Defined in: [satellite-core/src/types.ts:31](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-core/src/types.ts#L31)

Wallet icon provided by the wallet, usually a `data:` URI.

#### Inherited from

[`BaseConnector`](/packages/satellite-core/interfaces/BaseConnector.md).[`icon`](/packages/satellite-core/interfaces/BaseConnector.md#icon)

***

### isConnected

> **isConnected**: `boolean`

Defined in: [satellite-core/src/types.ts:29](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-core/src/types.ts#L29)

Whether the wallet reports the account as connected.

#### Inherited from

[`BaseConnector`](/packages/satellite-core/interfaces/BaseConnector.md).[`isConnected`](/packages/satellite-core/interfaces/BaseConnector.md#isconnected)

***

### isContractAddress

> **isContractAddress**: `boolean`

Defined in: [satellite-core/src/types.ts:27](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-core/src/types.ts#L27)

`true` when the account is a smart contract (for example a Safe), as reported by `checkIsContractAddress`.

#### Inherited from

[`BaseConnector`](/packages/satellite-core/interfaces/BaseConnector.md).[`isContractAddress`](/packages/satellite-core/interfaces/BaseConnector.md#iscontractaddress)

***

### rpcURL

> **rpcURL**: `string`

Defined in: [satellite-core/src/types.ts:25](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-core/src/types.ts#L25)

RPC URL of the connected chain, set by the adapter. EVM: the default RPC URL of the chain definition; Solana: the
URL configured for the cluster in the adapter's `rpcUrls`.

#### Inherited from

[`BaseConnector`](/packages/satellite-core/interfaces/BaseConnector.md).[`rpcURL`](/packages/satellite-core/interfaces/BaseConnector.md#rpcurl)

***

### signMessage?

> `optional` **signMessage?**: (`message`) => `Promise`\<`string`\>

Defined in: [satellite-core/src/types.ts:39](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-core/src/types.ts#L39)

Signs a UTF-8 message with the connected account and resolves to the signature: a hex string for EVM
(`personal_sign`), a base58 string for Solana (`solana:signMessage`). Rejects when the user declines.

#### Parameters

##### message

`string`

The message to sign.

#### Returns

`Promise`\<`string`\>

The signature.

#### Inherited from

[`BaseConnector`](/packages/satellite-core/interfaces/BaseConnector.md).[`signMessage`](/packages/satellite-core/interfaces/BaseConnector.md#signmessage)
