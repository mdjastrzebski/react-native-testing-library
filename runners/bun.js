'use strict';

const fs = require('node:fs');
const path = require('node:path');

const { plugin } = require('bun');
const { afterAll, afterEach, beforeAll, expect, jest } = require('bun:test');

const { connectTestRunner } = require('./connect.js');
const { findReactNativePackages, getManagedFilesPattern } = require('./managed-packages.js');
const { installRuntime } = require('./runtime.js');

connectTestRunner({
  advanceTimersByTime: (ms) => void jest.advanceTimersByTime(ms),
  async advanceTimersByTimeAsync(ms) {
    await Promise.resolve();
    // The test can go back to real timers before this line runs
    if (jest.isFakeTimers()) {
      jest.advanceTimersByTime(ms);
    }
    await Promise.resolve();
  },
  afterAll,
  afterEach,
  beforeAll,
  expect,
  isFakeTimers: () => jest.isFakeTimers(),
});

const packages = [...findReactNativePackages(process.cwd()), ...readList('RNTL_PACKAGES')];
const runtime = installRuntime({
  jest,
  jestResolver: process.env.RNTL_JEST_RESOLVER,
  jestSetupFiles: readList('RNTL_JEST_SETUP_FILES'),
  packages,
  platform: process.env.RNTL_PLATFORM ?? 'ios',
});

// Its exports include `screen`, which changes with each `render()`
const libraryPattern = new RegExp(
  `^${path.resolve(__dirname, '../dist').replaceAll(/[\\^$.*+?()[\]{}|]/g, '\\$&')}[\\\\/](?:index|pure)\\.js$`,
);
const facades = (globalThis.__RNTL_BUN_FACADES__ ??= new Map());

plugin({
  name: '@testing-library/react-native',
  setup(build) {
    build.onLoad({ filter: /^(?!.*[\\/]node_modules[\\/]).*\.[jt]sx?$/ }, ({ path: filename }) => ({
      contents: resolveImports(fs.readFileSync(filename, 'utf8'), filename),
      loader: path.extname(filename).slice(1),
    }));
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

/**
 * Changes `./Button` to `./Button.ios` if this file exists, and the name of a React Native package to
 * the file that `require` gets inside the packages. Bun does not call `onResolve` plugins for these
 * imports, and it ignores `moduleSuffixes` in `tsconfig.json`.
 */
function resolveImports(code, importer) {
  return code.replaceAll(
    /(\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)(['"])([^'"\n]+)\2/g,
    (statement, keyword, quote, request) => {
      const filename = request.startsWith('.')
        ? runtime.resolvePlatformFile(path.join(path.dirname(importer), request))
        : runtime.resolve(request, importer);
      return filename ? keyword + JSON.stringify(filename) : statement;
    },
  );
}

function readList(name) {
  return process.env[name]?.split(',') ?? [];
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
