import { matcherHint } from 'jest-matcher-utils';
import type { TestInstance } from 'test-renderer';

import { computeAriaDisabled } from '../helpers/accessibility';
import { formatElement } from '../helpers/format-element';
import { indent } from '../helpers/indent';
import type { MatcherContext } from './utils';
import { checkHostElement } from './utils';

export function toBeDisabled(this: MatcherContext, instance: TestInstance) {
  checkHostElement(instance, toBeDisabled, this);

  const isDisabled = computeAriaDisabled(instance);

  return {
    pass: isDisabled,
    message: () => {
      const is = this.isNot ? 'is' : 'is not';
      return [
        matcherHint(`${this.isNot ? '.not' : ''}.toBeDisabled`, 'instance', ''),
        '',
        `Received instance ${is} disabled:`,
        indent(formatElement(instance), 2),
      ].join('\n');
    },
  };
}

export function toBeEnabled(this: MatcherContext, instance: TestInstance) {
  checkHostElement(instance, toBeEnabled, this);

  const isEnabled = !computeAriaDisabled(instance);

  return {
    pass: isEnabled,
    message: () => {
      const is = this.isNot ? 'is' : 'is not';
      return [
        matcherHint(`${this.isNot ? '.not' : ''}.toBeEnabled`, 'instance', ''),
        '',
        `Received instance ${is} enabled:`,
        indent(formatElement(instance), 2),
      ].join('\n');
    },
  };
}
