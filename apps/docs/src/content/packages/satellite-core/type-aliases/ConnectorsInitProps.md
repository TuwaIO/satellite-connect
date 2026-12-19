# ConnectorsInitProps

> **ConnectorsInitProps** = `object`

Defined in: types.ts:7

App metadata for creating wallet connectors, such as the wagmi `walletConnect` and `coinbaseWallet` connectors.
Satellite Connect does not read it; UI kits such as Nova Connect accept it to configure their connectors.

## Properties

### appIcons?

> `optional` **appIcons?**: `string`[]

Defined in: types.ts:21

Array of icon URLs for WalletConnect

***

### appLogo?

> `optional` **appLogo?**: `string`

Defined in: types.ts:15

Logo for WalletConnect interface

***

### appLogoUrl?

> `optional` **appLogoUrl?**: `string`

Defined in: types.ts:11

Logo URL for Coinbase Wallet

***

### appName

> **appName**: `string`

Defined in: types.ts:9

Application name displayed in wallet interfaces

***

### appUrl?

> `optional` **appUrl?**: `string`

Defined in: types.ts:19

Application URL for WalletConnect

***

### description?

> `optional` **description?**: `string`

Defined in: types.ts:17

Application description for WalletConnect

***

### projectId?

> `optional` **projectId?**: `string`

Defined in: types.ts:13

WalletConnect project ID (required for WalletConnect functionality)
