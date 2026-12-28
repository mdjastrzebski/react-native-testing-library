import { defineConfig } from 'vitest/config';

import { reactNative } from './runners/vitest.mjs';

export default defineConfig({
  plugins: [reactNative()],
  test: {
    clearMocks: true,
    // These tests use `@jest/globals`, or load source files again with the `require` of Jest
    exclude: [
      'src/__tests__/auto-cleanup-skip.test.tsx',
      'src/helpers/__tests__/timers.test.ts',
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
