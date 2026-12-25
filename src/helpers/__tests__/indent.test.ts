import { indent } from '../indent';

test('indents each line', () => {
  expect(indent('<View>\n  <Text />\n</View>', 2)).toBe('  <View>\n    <Text />\n  </View>');
});

test('keeps the leading spaces of the text', () => {
  expect(indent('  John', 2)).toBe('    John');
});

test('does not indent blank lines', () => {
  expect(indent('a\n\nb', 2)).toBe('  a\n\n  b');
});
