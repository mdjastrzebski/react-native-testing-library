import { defineConfig } from 'vitest/config';

import { reactNative } from '../../vitest.js';

export default defineConfig({
  plugins: [reactNative()],
  test: { globals: true, include: ['package-tests/runners/*.test.tsx'] },
});
