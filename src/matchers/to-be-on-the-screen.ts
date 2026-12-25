import { matcherHint, RECEIVED_COLOR } from 'jest-matcher-utils';
import type { TestInstance } from 'test-renderer';

import { getContainerInstance } from '../helpers/component-tree';
import { formatElement } from '../helpers/format-element';
import { indent } from '../helpers/indent';
import { screen } from '../screen';
import type { MatcherContext } from './utils';
import { checkHostElement } from './utils';

export function toBeOnTheScreen(this: MatcherContext, instance: TestInstance) {
  if (instance !== null || !this.isNot) {
    checkHostElement(instance, toBeOnTheScreen, this);
  }

  const pass = instance === null ? false : screen.container === getContainerInstance(instance);

  const errorFound = () => {
    return `expected instance tree not to contain instance, but found\n${indent(formatElement(instance), 2)}`;
  };

  const errorNotFound = () => {
    return `instance could not be found in the instance tree`;
  };

  return {
    pass,
    message: () => {
      return [
        matcherHint(`${this.isNot ? '.not' : ''}.toBeOnTheScreen`, 'instance', ''),
        '',
        RECEIVED_COLOR(this.isNot ? errorFound() : errorNotFound()),
      ].join('\n');
    },
  };
}
