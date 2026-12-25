import { matcherHint } from 'jest-matcher-utils';
import type { TestInstance } from 'test-renderer';

import { computeAriaBusy } from '../helpers/accessibility';
import { formatElement } from '../helpers/format-element';
import { indent } from '../helpers/indent';
import type { MatcherContext } from './utils';
import { checkHostElement } from './utils';

export function toBeBusy(this: MatcherContext, instance: TestInstance) {
  checkHostElement(instance, toBeBusy, this);

  return {
    pass: computeAriaBusy(instance),
    message: () => {
      const matcher = matcherHint(`${this.isNot ? '.not' : ''}.toBeBusy`, 'instance', '');
      return [
        matcher,
        '',
        `Received instance is ${this.isNot ? '' : 'not '}busy:`,
        indent(formatElement(instance), 2),
      ].join('\n');
    },
  };
}
