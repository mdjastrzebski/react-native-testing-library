import { vi } from 'vitest';

import { withReplaceProperty } from './replace-property';

// The test suite of this repository uses the `jest` global. Users do not need this file.
Object.assign(globalThis, { jest: withReplaceProperty(vi) });
