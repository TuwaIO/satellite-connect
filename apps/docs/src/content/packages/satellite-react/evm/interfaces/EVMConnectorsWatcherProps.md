# EVMConnectorsWatcherProps

Defined in: [satellite-react/src/evm/EVMConnectorsWatcher.tsx:12](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-react/src/evm/EVMConnectorsWatcher.tsx#L12)

Props for the [EVMConnectorsWatcher](/packages/satellite-react/evm/functions/EVMConnectorsWatcher.md) component.

## Properties

### siwx?

> `optional` **siwx?**: [`SatelliteSiwxState`](/packages/satellite-core/interfaces/SatelliteSiwxState.md)

Defined in: [satellite-react/src/evm/EVMConnectorsWatcher.tsx:23](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-react/src/evm/EVMConnectorsWatcher.tsx#L23)

Optional Sign-In With X (SIWX) session state, for example the result of `useSiwxSession()` from
`@tuwaio/siwx-react`. The watcher is restarted when one of its fields changes.

***

### wagmiConfig

> **wagmiConfig**: `Config`

Defined in: [satellite-react/src/evm/EVMConnectorsWatcher.tsx:17](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-react/src/evm/EVMConnectorsWatcher.tsx#L17)

The wagmi `Config` from `@wagmi/core` that the EVM adapter uses. Its connections are watched with
`watchConnections`. A config created with `ssr: true` is hydrated by the watcher (see [EVMConnectorsWatcher](/packages/satellite-react/evm/functions/EVMConnectorsWatcher.md)).
