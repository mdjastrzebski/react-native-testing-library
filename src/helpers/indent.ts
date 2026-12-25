export function indent(text: string, size: number) {
  return text.replaceAll(/^(?!\s*$)/gm, ' '.repeat(size));
}
