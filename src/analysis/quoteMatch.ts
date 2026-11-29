function canonical(text: string) {
  let value = '';
  const offsets: number[] = [];
  for (let i = 0; i < text.length; i++) {
    let char = text[i]!;
    if (/\s/.test(char)) {
      if (value.endsWith(' ')) continue;
      char = ' ';
    }
    char = char
      .replace(/[“”]/g, '"')
      .replace(/[‘’]/g, "'")
      .replace(/[–—]/g, '-')
      .toLowerCase();
    for (const part of char) {
      value += part;
      offsets.push(i);
    }
  }
  return { value, offsets };
}
/** Tolerates typography and wrapping, never missing words or altered facts. */
export function sourceQuote(
  document: string,
  quote: string,
): string | undefined {
  const needle = canonical(quote).value.trim();
  if (needle.length < 4) return;
  const source = canonical(document);
  const start = source.value.indexOf(needle);
  if (start < 0) return;
  return document.slice(
    source.offsets[start],
    source.offsets[start + needle.length - 1]! + 1,
  );
}
