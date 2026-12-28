# Vitest and Bun

RNTL supports Vitest and Bun as experimental test runners. The code is in `runners/`. It is plain JavaScript that ships without a build.

## Key concepts

- **`runtime.js`** does the work that Jest does for the React Native preset. It loads React Native, and the packages that depend on it, as CommonJS modules: it strips Flow with Babel, resolves `.ios.js` files, and applies `jest.mock()` calls. It runs `jest/setup.js` from the React Native preset, so this repository has no copy of the mocks. Compiled files are cached in `node_modules/.cache/@testing-library/react-native`.
- **`managed-packages.js`** selects the packages that the runtime loads: React Native, `@react-native/*`, and each package with a peer dependency on `react-native`. The test runner loads all other files.
- **`vitest.js`** and **`bun.js`** connect the runtime to the module system of the runner.
- **`connect.js`** gives the library the timers, `expect` and hooks of the runner. The library reads them in `src/helpers/test-runner.ts`. In Jest nothing sets them, so the library uses the Jest globals.

## Tests

| Command                                              | What it does                                   |
| ---------------------------------------------------- | ---------------------------------------------- |
| `pnpm test:vitest` / `pnpm test:bun`                 | Run the tests in `src/`                        |
| `pnpm test:package:vitest` / `pnpm test:package:bun` | Test the built package. Run `pnpm build` first |

- The tests use the `jest` global. `runners/test-support/` supplies it for Vitest and Bun, and makes snapshots look the same as in Jest. These files are only for this repository and do not ship.
- Two test files apply only to Jest. `vitest.config.mts` and `bunfig.toml` exclude them.
- `src/__tests__/auto-cleanup-skip.test.tsx` needs isolated test files, so it fails with plain `bun test`.
- CI runs the tests with the newest and the oldest supported React Native version, because the mocks and the location of the preset changed between them.
