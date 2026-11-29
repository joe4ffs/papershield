export function chunk(text: string, size = 1800, overlap = 150) {
  if (size <= overlap || overlap < 0) throw new Error('Invalid chunk size');
  const result: { text: string; start: number }[] = [];
  for (let start = 0; start < text.length;) {
    let end = Math.min(start + size, text.length);
    const paragraph = text.lastIndexOf('\n', end);
    if (end < text.length && paragraph > start + size / 2) end = paragraph;
    result.push({ text: text.slice(start, end), start });
    if (end === text.length) break;
    start = end - overlap;
  }
  return result;
}
