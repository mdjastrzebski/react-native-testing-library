import * as React from 'react';
import { Platform, Pressable, Text } from 'react-native';

import { render, screen, userEvent } from '../..';

// The same tests run in Jest, Vitest and Bun, against the built package.
test('renders, handles events and extends `expect`', async () => {
  function Counter() {
    const [count, setCount] = React.useState(0);
    return (
      <Pressable role="button" onPress={() => setCount(count + 1)}>
        <Text>Count: {count}</Text>
      </Pressable>
    );
  }

  await render(<Counter />);
  await userEvent.press(screen.getByRole('button'));

  expect(screen.getByText('Count: 1')).toBeOnTheScreen();
  expect(Platform.OS).toBe('ios');
});

test('cleans up after the previous test', () => {
  expect(() => screen.toJSON()).toThrow('`render` function has not been called');
});
