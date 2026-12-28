import { fileURLToPath } from 'node:url';

import managedPackages from './managed-packages.js';
import runtime from './runtime.js';

const SETUP_FILE = fileURLToPath(new URL('./vitest-setup.mjs', import.meta.url));
const ASSET_PATTERN = /\.(bmp|gif|jpe?g|mp4|png|psd|svg|webp)$/;
const ASSET_PREFIX = '\0react-native-asset:';
const EXTENSIONS = ['.mjs', '.js', '.mts', '.ts', '.jsx', '.tsx', '.json'];
// The Vitest defaults without `requestAnimationFrame`. The preset of React Native implements it with
// `setTimeout`, so animations end at the same time as in Jest.
const FAKE_TIMERS = [
  'setTimeout',
  'clearTimeout',
  'setInterval',
  'clearInterval',
  'setImmediate',
  'clearImmediate',
  'performance',
  'Date',
];

/**
 * Vitest plugin that runs React Native tests in Node.
 *
 * @param {{ jestResolver?: string, jestSetupFiles?: string[], packages?: string[], platform?: 'ios' | 'android' }} [options]
 * `packages` adds packages that the plugin does not find: it finds each package with a peer
 * dependency on `react-native`. `jestSetupFiles` are the Jest setup files of these packages.
 */
export function reactNative({
  jestResolver,
  jestSetupFiles = [],
  packages: extraPackages = [],
  platform = 'ios',
} = {}) {
  let resolver;

  return {
    name: '@testing-library/react-native',
    enforce: 'pre',
    // Vitest handles asset files before it calls plugins, so the plugin changes their ids
    async resolveId(source, importer) {
      if (!ASSET_PATTERN.test(source)) {
        // `require` inside the packages must get the same file, or there are two copies of a package
        return importer && !source.startsWith('.') && !source.startsWith('\0')
          ? resolver.resolve(source, importer)
          : undefined;
      }
      const resolved = await this.resolve(source, importer, { skipSelf: true });
      return resolved && `${ASSET_PREFIX}${resolved.id}.js`;
    },
    load(id) {
      if (!id.startsWith(ASSET_PREFIX)) {
        return undefined;
      }
      const filename = JSON.stringify(id.slice(ASSET_PREFIX.length, -'.js'.length));
      return `export default globalThis[Symbol.for('@testing-library/react-native/runtime')].load(${filename});`;
    },
    config(config) {
      const projectRoot = config.root ?? process.cwd();
      const packages = [...managedPackages.findReactNativePackages(projectRoot), ...extraPackages];
      resolver = runtime.createResolver({ jestResolver, packages, platform, projectRoot });

      // Vite adds the returned arrays at the end, but this setup file must run before the user's files
      config.test ??= {};
      config.test.setupFiles = [SETUP_FILE, config.test.setupFiles ?? []].flat();

      return {
        resolve: {
          conditions: ['react-native'],
          extensions: [`.${platform}`, '.native', ''].flatMap((variant) =>
            EXTENSIONS.map((extension) => variant + extension),
          ),
        },
        test: {
          environment: 'node',
          fakeTimers: config.test.fakeTimers?.toFake ? {} : { toFake: FAKE_TIMERS },
          env: {
            RNTL_RUNTIME_OPTIONS: JSON.stringify({
              jestResolver,
              jestSetupFiles,
              packages,
              platform,
              projectRoot,
            }),
          },
          server: {
            deps: {
              external: [managedPackages.getManagedFilesPattern(packages)],
            },
          },
        },
      };
    },
  };
}
