# Vitest and Bun support (prototype)

`runtime.js` loads React Native and the packages that depend on it, with Babel and the mocks from
`@react-native/jest-preset`. `connect.js` gives the library the timers, `expect` and hooks of the runner.

## Vitest

```ts
import { reactNative } from '@testing-library/react-native/runners/vitest.mjs';

export default defineConfig({ plugins: [reactNative()] });
```

## Bun

```toml
[test]
preload = ["@testing-library/react-native/runners/bun.js"]
```

## Tests of this repository

- `pnpm test:vitest`: all tests pass. Three files that need Jest are excluded.
- `pnpm test:bun`: 20 tests fail, because of differences in the `expect`, snapshots, timers and module
  reset of Bun. Bun also adds two entries to the `.snap` files. Do not commit them.

## Reanimated

Reanimated has a Jest resolver that selects files without native code. Set
`jestResolver: 'react-native-reanimated/jest/resolver'` in the Vitest plugin, or the
`RNTL_JEST_RESOLVER` environment variable for Bun.
