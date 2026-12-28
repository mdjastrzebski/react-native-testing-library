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

It needs Bun 1.5.0 or later.

Use `bun test --parallel` or `bun test --isolate` to give each test file its own globals, as in Jest.
Without these options, a mock or a fake timer that a test file does not restore stays active in the
next files.

## Tests of this repository

`pnpm test:vitest` and `pnpm test:bun` run all tests except two files that apply only to Jest. `auto-cleanup-skip.test.tsx` also needs isolated test files.

## Reanimated

Reanimated has a Jest resolver that selects files without native code. Set
`jestResolver: 'react-native-reanimated/jest/resolver'` in the Vitest plugin, or the
`RNTL_JEST_RESOLVER` environment variable for Bun.
