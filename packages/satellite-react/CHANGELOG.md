# Changelog

## [1.0.0](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.10.5...satellite-react-v1.0.0) (2027-01-01)


### Features

* **satellite-core:** export isUserRejection ([51f1e06](https://github.com/TuwaIO/satellite-connect/commit/51f1e0677451e82f062df28c41b62cc353119db3))
* **satellite-evm:** look up ENS avatars only with the ensAvatar option ([51f1e06](https://github.com/TuwaIO/satellite-connect/commit/51f1e0677451e82f062df28c41b62cc353119db3))
* **satellite-solana:** add a view-only wallet for development and support ([51f1e06](https://github.com/TuwaIO/satellite-connect/commit/51f1e0677451e82f062df28c41b62cc353119db3))
* **satellite-solana:** look up SNS names and pictures only with the snsName and snsAvatar options ([51f1e06](https://github.com/TuwaIO/satellite-connect/commit/51f1e0677451e82f062df28c41b62cc353119db3))


### Bug Fixes

* **satellite-core:** do not bring back a wallet that was disconnected meanwhile ([51f1e06](https://github.com/TuwaIO/satellite-connect/commit/51f1e0677451e82f062df28c41b62cc353119db3))
* **satellite-core:** return no adapter for a chain family without one ([51f1e06](https://github.com/TuwaIO/satellite-connect/commit/51f1e0677451e82f062df28c41b62cc353119db3))
* **satellite-core:** save the account a wallet has moved to ([51f1e06](https://github.com/TuwaIO/satellite-connect/commit/51f1e0677451e82f062df28c41b62cc353119db3))
* **satellite-evm:** disconnect a wallet that has left while another one stays connected ([51f1e06](https://github.com/TuwaIO/satellite-connect/commit/51f1e0677451e82f062df28c41b62cc353119db3))
* **satellite-evm:** sign and switch the network with the wallet that was asked ([51f1e06](https://github.com/TuwaIO/satellite-connect/commit/51f1e0677451e82f062df28c41b62cc353119db3))
* **satellite-evm:** the deprecated siwe option is gone, siwx takes its place ([51f1e06](https://github.com/TuwaIO/satellite-connect/commit/51f1e0677451e82f062df28c41b62cc353119db3))
* **satellite-evm:** write the address of a connection as EIP-55 has it ([51f1e06](https://github.com/TuwaIO/satellite-connect/commit/51f1e0677451e82f062df28c41b62cc353119db3))
* **satellite-solana:** disconnect a wallet that has disappeared ([51f1e06](https://github.com/TuwaIO/satellite-connect/commit/51f1e0677451e82f062df28c41b62cc353119db3))
* **satellite-solana:** end a balance request that has no answer after 30 seconds ([51f1e06](https://github.com/TuwaIO/satellite-connect/commit/51f1e0677451e82f062df28c41b62cc353119db3))
* **satellite-solana:** refuse localnet without a URL before the wallet is asked ([51f1e06](https://github.com/TuwaIO/satellite-connect/commit/51f1e0677451e82f062df28c41b62cc353119db3))
* **satellite-solana:** set an upper bound for the @solana/kit peer ([51f1e06](https://github.com/TuwaIO/satellite-connect/commit/51f1e0677451e82f062df28c41b62cc353119db3))

## [0.10.5](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.10.4...satellite-react-v0.10.5) (2026-11-17)


### Bug Fixes

* **deps:** Next.js 16.4.6, docs-ui 0.12.3, and the latest external packages ([#91](https://github.com/TuwaIO/satellite-connect/issues/91)) ([c7de0ba](https://github.com/TuwaIO/satellite-connect/commit/c7de0ba3f6aec15d82cfef20ad88b2b4883d7ee9))

## [0.10.4](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.10.3...satellite-react-v0.10.4) (2026-11-07)


### Bug Fixes

* a connect of another wallet leaves the earlier attempt behind ([#80](https://github.com/TuwaIO/satellite-connect/issues/80)) ([ad91f5c](https://github.com/TuwaIO/satellite-connect/commit/ad91f5cb232550db6a5734a2bfcdc6ffe3bd1955))

## [0.10.3](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.10.2...satellite-react-v0.10.3) (2026-11-07)


### Bug Fixes

* Satellite takes the connector type and the shared context from Orbit, and dependencies are updated ([#78](https://github.com/TuwaIO/satellite-connect/issues/78)) ([5354ae1](https://github.com/TuwaIO/satellite-connect/commit/5354ae16abba1ff35bc6eda034e50b600391b287))

## [0.10.2](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.10.1...satellite-react-v0.10.2) (2026-10-28)


### Bug Fixes

* **deps:** update dependencies except TypeScript ([0b675b0](https://github.com/TuwaIO/satellite-connect/commit/0b675b01828362d0b01367793ab95964e5b8080a))

## [0.10.1](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.10.0...satellite-react-v0.10.1) (2026-10-28)


### Bug Fixes

* **satellite-core,satellite-evm,satellite-solana:** restore only the last wallet on load and never disconnect wallets the page did not connect ([55420a4](https://github.com/TuwaIO/satellite-connect/commit/55420a43bd6a130e42546b2f6a7cc892871b3ea9))

## [0.10.0](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.9.1...satellite-react-v0.10.0) (2026-10-15)


### Features

* updated packages & docs; added rememberWallet ([fb0ba48](https://github.com/TuwaIO/satellite-connect/commit/fb0ba48b75ed1c987d439c2d6692555a8e59dbcb))

## [0.9.1](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.9.0...satellite-react-v0.9.1) (2026-10-15)


### Bug Fixes

* list installed EVM wallets again, wagmi keeps nothing in the browser with a no-op storage instead of storage: null ([d8cb6a6](https://github.com/TuwaIO/satellite-connect/commit/d8cb6a67f6aad1a60262af3d18de71e885fb17e3))

## [0.9.0](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.8.0...satellite-react-v0.9.0) (2026-10-09)


### Features

* sign in with Solana off-chain messages for hardware wallet accounts and update TUWA packages ([70c11c5](https://github.com/TuwaIO/satellite-connect/commit/70c11c5a20c4d1df6bf3b28cb900d000f07e1c4d))

## [0.8.0](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.7.0...satellite-react-v0.8.0) (2026-10-07)


### Features

* read SIWX sessions with @tuwaio/orbit-core ([746c7be](https://github.com/TuwaIO/satellite-connect/commit/746c7bea993dbdac78cde377f7a2a3995b4afeb5))

## [0.7.0](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.6.3...satellite-react-v0.7.0) (2026-10-03)


### Features

* accept genesis-hash Solana chain IDs ([be6d8e1](https://github.com/TuwaIO/satellite-connect/commit/be6d8e126196c41100010274b1e96982708d1850))

## [0.6.3](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.6.2...satellite-react-v0.6.3) (2026-10-01)


### Bug Fixes

* hydrate the wagmi config in EVMConnectorsWatcher ([6c9cda1](https://github.com/TuwaIO/satellite-connect/commit/6c9cda11c35c932a15788aa2894f895ba0c22146))

## [0.6.2](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.6.1...satellite-react-v0.6.2) (2026-09-30)


### Bug Fixes

* updated docs links and packages ([cd07862](https://github.com/TuwaIO/satellite-connect/commit/cd0786240752002a280728c3ededd33ac5ef98d4))

## [0.6.1](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.6.0...satellite-react-v0.6.1) (2026-09-27)


### Bug Fixes

* updated auto connect ([3def17c](https://github.com/TuwaIO/satellite-connect/commit/3def17c79ca06f071d88741f00e2aa5bcd7e8685))

## [0.6.0](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.5.0...satellite-react-v0.6.0) (2026-09-27)


### Features

* packages docs layout and security fixes ([037d1ac](https://github.com/TuwaIO/satellite-connect/commit/037d1aca99b33890da800ece2164cbbc41a5d4e0))


### Bug Fixes

* updated packages ([13ead88](https://github.com/TuwaIO/satellite-connect/commit/13ead88276e67a91b3de5d74a8ff64bdbb6867c4))

## [0.5.0](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.4.10...satellite-react-v0.5.0) (2026-09-08)


### Features

* migrated from gill to solana/kit & fixed tests ([2c21a97](https://github.com/TuwaIO/satellite-connect/commit/2c21a9769a545a040d3a9c69ab8d5776bece2752))
* update ([2ac2df4](https://github.com/TuwaIO/satellite-connect/commit/2ac2df441021d18ca747b92bf91294327bf62e69))


### Bug Fixes

* prepared for release ([44ca9e9](https://github.com/TuwaIO/satellite-connect/commit/44ca9e9bc1059d33042ed6f039c6b3448c1c8492))
* updated packages ([a24a5bc](https://github.com/TuwaIO/satellite-connect/commit/a24a5bcfe7208bf3a88225e8ffcd1f09f200e658))
* updated peers deps and packages ([aaf0598](https://github.com/TuwaIO/satellite-connect/commit/aaf05985da870f106a6da3c96a18d8433fdf6fa9))

## [0.4.10](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.4.9...satellite-react-v0.4.10) (2026-08-15)

### Bug Fixes

- updated packages ([3b8f9bf](https://github.com/TuwaIO/satellite-connect/commit/3b8f9bfa2f76afdc58e73ca379f0dd18ea5efa47))

## [0.4.9](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.4.8...satellite-react-v0.4.9) (2026-08-14)

### Bug Fixes

- updated packages ([e0d56ee](https://github.com/TuwaIO/satellite-connect/commit/e0d56ee889a12b28e50796c68c422de70a128907))

## [0.4.8](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.4.7...satellite-react-v0.4.8) (2026-08-14)

### Bug Fixes

- updated packages and tests ([0e8d04f](https://github.com/TuwaIO/satellite-connect/commit/0e8d04fcf17ba37d2883382efacd1d9867dc3074))

## [0.4.7](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.4.6...satellite-react-v0.4.7) (2026-08-14)

### Bug Fixes

- updated packages & docs and added tests ([0782f7c](https://github.com/TuwaIO/satellite-connect/commit/0782f7ce2ddf1df4b5e76a23c0e79adf25cd9224))

## [0.4.6](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.4.5...satellite-react-v0.4.6) (2026-08-09)

### Bug Fixes

- updated solana adapter and watcher ([128e1a1](https://github.com/TuwaIO/satellite-connect/commit/128e1a18c86955dfec9e34221c8f5e083a1bcd9f))

## [0.4.5](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.4.4...satellite-react-v0.4.5) (2026-08-09)

### Bug Fixes

- updated packages and solana watcher fixes ([9164d76](https://github.com/TuwaIO/satellite-connect/commit/9164d761b4252338c27253d4b1a56711fc979339))

## [0.4.4](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.4.3...satellite-react-v0.4.4) (2026-08-09)

### Bug Fixes

- updated packages ([9274606](https://github.com/TuwaIO/satellite-connect/commit/9274606fb8b19bc44766ece936df2fcf556ee175))

## [0.4.3](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.4.2...satellite-react-v0.4.3) (2026-08-08)

### Bug Fixes

- added global contex for satellite hook ([e6d13fa](https://github.com/TuwaIO/satellite-connect/commit/e6d13fab2d14a28268d2241c54953fdad3f02694))

## [0.4.2](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.4.1...satellite-react-v0.4.2) (2026-08-08)

### Bug Fixes

- typing ([9a7259a](https://github.com/TuwaIO/satellite-connect/commit/9a7259aa5376ef8532a7e374166b21b6d3a2ddde))

## [0.4.1](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.4.0...satellite-react-v0.4.1) (2026-08-08)

### Bug Fixes

- updated exports ([76edf20](https://github.com/TuwaIO/satellite-connect/commit/76edf20d9490baa6d240b96f76fed5e6b23f358e))

## [0.4.0](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.3.11...satellite-react-v0.4.0) (2026-08-08)

### Features

- SIWE deprecation and logic update ([#49](https://github.com/TuwaIO/satellite-connect/issues/49)) ([a0e5bfb](https://github.com/TuwaIO/satellite-connect/commit/a0e5bfb84040193e512a27d03fc93ece671a2748))

## [0.3.11](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.3.10...satellite-react-v0.3.11) (2026-08-02)

### Bug Fixes

- updated packages ([a848a79](https://github.com/TuwaIO/satellite-connect/commit/a848a79b3b545650bf2d8169d726db69f9413d3f))

## [0.3.10](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.3.9...satellite-react-v0.3.10) (2026-07-24)

### Bug Fixes

- updated packages and added socket.json ([b75b7a4](https://github.com/TuwaIO/satellite-connect/commit/b75b7a4c8c96a185862b5afea13f411c8917dae9))

## [0.3.9](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.3.8...satellite-react-v0.3.9) (2026-07-20)

### Bug Fixes

- updated recent connection logic and fix linter ([96016eb](https://github.com/TuwaIO/satellite-connect/commit/96016eb2b63e5adf73e57e8b67ab387b28b499a8))

## [0.3.8](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.3.7...satellite-react-v0.3.8) (2026-07-19)

### Bug Fixes

- updated packages ([e94db23](https://github.com/TuwaIO/satellite-connect/commit/e94db2312a6ca97ec7077d9c274234a9a4664991))

## [0.3.7](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.3.6...satellite-react-v0.3.7) (2026-06-29)

### Bug Fixes

- docs meta ([4dc5e53](https://github.com/TuwaIO/satellite-connect/commit/4dc5e53b7865b93ff739877e5e76169fb4e1bfaa))

## [0.3.6](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.3.5...satellite-react-v0.3.6) (2026-06-21)

### Bug Fixes

- updated packages and docs ([8d7d3d7](https://github.com/TuwaIO/satellite-connect/commit/8d7d3d7b88a4dc1d46f206a8e37692d5f82fb652))

## [0.3.5](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.3.4...satellite-react-v0.3.5) (2026-05-28)

### Bug Fixes

- updated packages ([7eb1c61](https://github.com/TuwaIO/satellite-connect/commit/7eb1c61df6ad47dfbc9b464748e917bf87601118))

## [0.3.4](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.3.3...satellite-react-v0.3.4) (2026-05-09)

### Bug Fixes

- updated packages ([9076c28](https://github.com/TuwaIO/satellite-connect/commit/9076c28e93fbfb7b795efa47456d352a62a6d817))

## [0.3.3](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.3.2...satellite-react-v0.3.3) (2026-05-09)

### Bug Fixes

- dynamic parameters ([#38](https://github.com/TuwaIO/satellite-connect/issues/38)) ([9fcccdb](https://github.com/TuwaIO/satellite-connect/commit/9fcccdbf3575d3b1561ca8e8eefc6c3317209c6d))

## [0.3.2](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.3.1...satellite-react-v0.3.2) (2026-04-27)

### Bug Fixes

- updated evm ens utils + adpater + docs ([d480c5b](https://github.com/TuwaIO/satellite-connect/commit/d480c5b4861b5c9b06e6c35c5fdcfbeffb6d875a))
- updated imports in react package ([37ca8c9](https://github.com/TuwaIO/satellite-connect/commit/37ca8c9fa43367e76aa81ee7273e85b2c7c71109))
- updated packages ([3456b61](https://github.com/TuwaIO/satellite-connect/commit/3456b61996a9f70dca889b49d2846ad18b47147b))
- updated packages and added chains params to evm adapter ([cf807ab](https://github.com/TuwaIO/satellite-connect/commit/cf807abd1b739f558a6ed495bbd48e29099c1536))

## [0.3.1](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.3.0...satellite-react-v0.3.1) (2026-03-03)

### Bug Fixes

- updated packages ([1110533](https://github.com/TuwaIO/satellite-connect/commit/1110533f6dd756990df408391b2d9a70779a21ef))

## [0.3.0](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.2.8...satellite-react-v0.3.0) (2026-02-02)

### Features

- updated errors handling | updated packages ([#31](https://github.com/TuwaIO/satellite-connect/issues/31)) ([c5a0005](https://github.com/TuwaIO/satellite-connect/commit/c5a000546e935cb3a063106476ab535f2feb391f))

## [0.2.8](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.2.7...satellite-react-v0.2.8) (2026-01-29)

### Bug Fixes

- update packages ([a7d5006](https://github.com/TuwaIO/satellite-connect/commit/a7d5006e2c027a06420283f5f81dd7ee410b9b42))

## [0.2.7](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.2.6...satellite-react-v0.2.7) (2026-01-29)

### Bug Fixes

- update docs ([0d21dbd](https://github.com/TuwaIO/satellite-connect/commit/0d21dbd94ead485b6eab0c8a688a35f3c3ce0e12))

## [0.2.6](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.2.5...satellite-react-v0.2.6) (2026-01-23)

### Bug Fixes

- update packages and added Agent.md ([45957c3](https://github.com/TuwaIO/satellite-connect/commit/45957c3d289c9454c7a15d327e8081ff219abdb8))

## [0.2.5](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.2.4...satellite-react-v0.2.5) (2026-01-14)

### Bug Fixes

- update packages ([1bf05b2](https://github.com/TuwaIO/satellite-connect/commit/1bf05b223ae586e771ed09e8a24b653f76aa41e5))

## [0.2.4](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.2.3...satellite-react-v0.2.4) (2026-01-07)

### Bug Fixes

- optimized packages size after build ([#23](https://github.com/TuwaIO/satellite-connect/issues/23)) ([c30305b](https://github.com/TuwaIO/satellite-connect/commit/c30305b18f83c4cfa8a5f749f00d941c185b3aa6))

## [0.2.3](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.2.2...satellite-react-v0.2.3) (2025-12-28)

### Bug Fixes

- adapters independent logic ([#21](https://github.com/TuwaIO/satellite-connect/issues/21)) ([bc94646](https://github.com/TuwaIO/satellite-connect/commit/bc94646579a6cb5e15a072349b38567443a64507))

## [0.2.2](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.2.1...satellite-react-v0.2.2) (2025-12-15)

### Bug Fixes

- update packages ([04bdb63](https://github.com/TuwaIO/satellite-connect/commit/04bdb63eef3ea8593d15070361ed8e9ae597edd2))

## [0.2.1](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.2.0...satellite-react-v0.2.1) (2025-12-04)

### Bug Fixes

- update packages ([cfbfb87](https://github.com/TuwaIO/satellite-connect/commit/cfbfb8736de8a433154a2edf96d8802ccb2f25a1))

## [0.2.0](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.1.3...satellite-react-v0.2.0) (2025-12-01)

### Features

- update packages and logic ([#17](https://github.com/TuwaIO/satellite-connect/issues/17)) ([e74539e](https://github.com/TuwaIO/satellite-connect/commit/e74539e8f2b644a19f46e6405084f624c3fa3525))

## [0.1.3](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.1.2...satellite-react-v0.1.3) (2025-10-29)

### Bug Fixes

- update packages ([8e5f6a7](https://github.com/TuwaIO/satellite-connect/commit/8e5f6a7e75481f43dc2682914d1270afbbcc3735))

## [0.1.2](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.1.1...satellite-react-v0.1.2) (2025-10-23)

### Bug Fixes

- update packages and README's ([b8450ca](https://github.com/TuwaIO/satellite-connect/commit/b8450ca5aedec34495ca61d463a06bcc7122c1d6))

## [0.1.1](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.1.0...satellite-react-v0.1.1) (2025-10-22)

### Bug Fixes

- test watchers ([#6](https://github.com/TuwaIO/satellite-connect/issues/6)) ([9eba287](https://github.com/TuwaIO/satellite-connect/commit/9eba28760972f7862cf560c1f964c6060edf3694))

## [0.1.0](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.0.4...satellite-react-v0.1.0) (2025-10-21)

### Features

- added siwe next auth package and finished complex logic fixes ([#4](https://github.com/TuwaIO/satellite-connect/issues/4)) ([07f16ca](https://github.com/TuwaIO/satellite-connect/commit/07f16ca24a2b42ebe00b8636de6889efd8cb5756))

## [0.0.4](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.0.3...satellite-react-v0.0.4) (2025-09-25)

### Bug Fixes

- readme's ([f798a7a](https://github.com/TuwaIO/satellite-connect/commit/f798a7a8b6779f0c912b215cee3e56c2f0f623d8))

## [0.0.3](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.0.2...satellite-react-v0.0.3) (2025-09-25)

### Bug Fixes

- initialize deploy to npm ([b71fe90](https://github.com/TuwaIO/satellite-connect/commit/b71fe901d1eadfc065689d6c1054535fdffc7308))

## [0.0.2](https://github.com/TuwaIO/satellite-connect/compare/satellite-react-v0.0.1...satellite-react-v0.0.2) (2025-09-25)

### Bug Fixes

- added typedocs ([49b38ff](https://github.com/TuwaIO/satellite-connect/commit/49b38ffcdc75724c7917425f1ae5bfff12102201))
- finished initial evm connection ([46085d2](https://github.com/TuwaIO/satellite-connect/commit/46085d28e0b4ff146f6da7e03a614830032927cd))
- finished initial solana connection ([bbc901b](https://github.com/TuwaIO/satellite-connect/commit/bbc901b8bff3563e4096dc064e78e33cabbe6cb0))
- readmes ([8af5ba7](https://github.com/TuwaIO/satellite-connect/commit/8af5ba76f248b2d5386322999904d21ced4220f4))
