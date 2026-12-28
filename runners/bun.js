'use strict';

const path = require('node:path');

const { plugin, semver } = require('bun');
const { afterAll, afterEach, beforeAll, expect, jest } = require('bun:test');

const { plugins: snapshotPlugins } = require('pretty-format');

const { connectTestRunner } = require('./connect.js');
const { findReactNativePackages, getManagedFilesPattern } = require('./managed-packages.js');
const { installRuntime } = require('./runtime.js');

// Its exports include `screen`, which changes with each `render()`
const libraryPattern = new RegExp(
  `^${path.resolve(__dirname, '../dist').replaceAll(/[\\^$.*+?()[\]{}|]/g, '\\$&')}[\\\\/](?:index|pure)\\.js$`,
);
const facades = (globalThis.__RNTL_BUN_FACADES__ ??= new Map());

function setupReactNative({
  jestResolver,
  jestSetupFiles = [],
  packages: extraPackages = [],
  platform = 'ios',
} = {}) {
  if (!semver.satisfies(Bun.version, '>=1.5.0')) {
    throw new Error(
      `React Native Testing Library needs Bun 1.5.0 or later, but this is ${Bun.version}.`,
    );
  }

  // Print the result of `toJSON()` as JSX, as Jest and Vitest do
  expect.addSnapshotSerializer(snapshotPlugins.ReactTestComponent);

  // The preset of React Native implements `requestAnimationFrame` with `setTimeout`. If Bun also fakes
  // it, animations end later than in Jest.
  const { useFakeTimers } = jest;
  jest.useFakeTimers = (options) =>
    useFakeTimers.call(jest, {
      doNotFake: ['requestAnimationFrame', 'cancelAnimationFrame'],
      ...options,
    });

  connectTestRunner({
    advanceTimersByTime: (ms) => void jest.advanceTimersByTime(ms),
    async advanceTimersByTimeAsync(ms) {
      // The test can go back to real timers before this line runs
      if (jest.isFakeTimers()) {
        await jest.advanceTimersByTimeAsync(ms);
      }
    },
    afterAll,
    afterEach,
    beforeAll,
    expect,
    isFakeTimers: () => jest.isFakeTimers(),
  });

  const packages = [...findReactNativePackages(process.cwd()), ...extraPackages];
  const runtime = installRuntime({
    jest,
    jestResolver,
    jestSetupFiles,
    packages,
    platform,
  });

  plugin({
    name: '@testing-library/react-native',
    setup(build) {
      // `require` inside the packages must get the same file, or there are two copies of a package
      build.onResolve({ filter: /^[^./]/ }, ({ importer, path: request }) => {
        const filename = importer && runtime.resolve(request, importer);
        return filename ? { path: filename } : undefined;
      });
      build.onResolve({ filter: /^\.\.?(\/|$)/ }, ({ importer, path: request }) => {
        const filename = importer.includes('node_modules')
          ? undefined
          : runtime.resolvePlatformFile(path.join(path.dirname(importer), request));
        return filename ? { path: filename } : undefined;
      });
      build.onLoad({ filter: runtime.assetPattern }, ({ path: filename }) => ({
        contents: `const m = ${JSON.stringify(runtime.load(filename))}; export { m as default, m as 'module.exports' };`,
        loader: 'js',
      }));
      build.onLoad({ filter: getManagedFilesPattern(packages) }, ({ path: filename }) =>
        createFacade(filename, runtime.load(filename)),
      );
      build.onLoad({ filter: libraryPattern }, ({ path: filename }) =>
        createFacade(filename, runtime.loadCompiled(filename)),
      );
    },
  });
}

/**
 * Bun reads all exports of a CommonJS module once, when an ES module imports it. This function
 * creates an ES module for two cases where that is a problem:
 *
 * - React Native has lazy exports: some print a deprecation warning when you read them, and some need
 *   a native module that tests do not have. The facade hides these warnings, and exports `undefined`
 *   if the read fails.
 * - The library changes its `screen` export. The facade updates it.
 */
function createFacade(filename, exports) {
  const names = Object.keys(exports).filter((name) => /^[\w$]+$/.test(name) && name !== 'default');
  const facade = { exports, values: readSilently(exports, names) };
  facades.set(filename, facade);

  return {
    loader: 'js',
    contents: [
      `const facade = globalThis.__RNTL_BUN_FACADES__.get(${JSON.stringify(filename)});`,
      'const m = facade.exports;',
      'export default m.__esModule ? m.default : m;',
      ...names.map(
        (name, index) => `let e${index} = facade.values.${name}; export { e${index} as ${name} };`,
      ),
      names.includes('screen')
        ? `globalThis.__RNTL_SCREEN_LISTENERS__.add(() => { e${names.indexOf('screen')} = m.screen; });`
        : '',
      `export { m as 'module.exports' };`,
    ].join('\n'),
  };
}

function readSilently(exports, names) {
  const { warn } = console;
  console.warn = () => {};
  try {
    return Object.fromEntries(names.map((name) => [name, readExport(exports, name)]));
  } finally {
    console.warn = warn;
  }
}

function readExport(exports, name) {
  try {
    return exports[name];
  } catch {
    return undefined;
  }
}

module.exports = { setupReactNative };
