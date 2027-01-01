# EVMWatcherConfig

Defined in: [satellite-evm/src/utils/createEVMConnectionsWatcher.ts:64](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-evm/src/utils/createEVMConnectionsWatcher.ts#L64)

Configuration of [createEVMConnectionsWatcher](/packages/satellite-evm/functions/createEVMConnectionsWatcher.md).

## Properties

### siwx?

> `optional` **siwx?**: [`SatelliteSiwxState`](/packages/satellite-core/interfaces/SatelliteSiwxState.md)

Defined in: [satellite-evm/src/utils/createEVMConnectionsWatcher.ts:68](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-evm/src/utils/createEVMConnectionsWatcher.ts#L68)

Optional SIWX session state. See `SatelliteSiwxState` from `@tuwaio/satellite-core`.

***

### wagmiConfig

> **wagmiConfig**: `Config`

Defined in: [satellite-evm/src/utils/createEVMConnectionsWatcher.ts:66](https://github.com/TuwaIO/satellite-connect/blob/main/packages/satellite-evm/src/utils/createEVMConnectionsWatcher.ts#L66)

The wagmi config used by the EVM adapter. Its connections are watched.
