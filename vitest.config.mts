import { defineConfig } from 'vitest/config';

import { reactNative } from './runners/vitest.mjs';

export default defineConfig({
  plugins: [reactNative()],
  test: {
    clearMocks: true,
    // These tests apply only to Jest: its global types, and the timers that the library finds without
    // help from a setup file
    exclude: [
      'src/helpers/__tests__/timers-polyfill.test.ts',
      'src/matchers/__tests__/jest-globals-types.test.tsx',
    ],
    globals: true,
    include: ['src/**/__tests__/**/*.test.{ts,tsx}'],
    resolveSnapshotPath: (testPath, extension) =>
      testPath.replace('/src/', '/node_modules/.cache/vitest-snapshots/') + extension,
    setupFiles: ['./runners/test-support/jest-global-vitest.ts', './jest-setup.ts'],
    snapshotSerializers: ['./runners/test-support/jest-snapshot-format.ts'],
    testTimeout: 60000,
  },
});
