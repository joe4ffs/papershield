import { normalize } from './patterns';
import type { Detection } from './types';
const rank = { pattern: 3, local_ai: 2, user: 1 };
export function mergeDetections(input: Detection[]): Detection[] {
  const unique = new Map<string, Detection>();
  for (const d of [...input].sort((a, b) => rank[b.source] - rank[a.source])) {
    const key = normalize(d.value);
    if (!unique.has(key) && d.occurrences.length)
      unique.set(key, { ...d, occurrences: [...d.occurrences] });
  }
  const counters: Record<string, number> = {};
  return [...unique.values()]
    .sort(
      (a, b) => (a.occurrences[0]?.start ?? 0) - (b.occurrences[0]?.start ?? 0),
    )
    .map((d) => {
      const n = (counters[d.type] ?? 0) + 1;
      counters[d.type] = n;
      return { ...d, placeholder: `[${d.type}_${n}]` };
    });
}
export function selectedSpans(detections: Detection[]) {
  const candidates = detections
    .filter((d) => d.enabled)
    .flatMap((d) => d.occurrences.map((o) => ({ ...o, detection: d })));
  candidates.sort(
    (a, b) =>
      b.end - b.start - (a.end - a.start) ||
      rank[b.detection.source] - rank[a.detection.source],
  );
  const selected: typeof candidates = [];
  for (const span of candidates)
    if (!selected.some((s) => span.start < s.end && span.end > s.start))
      selected.push(span);
  return selected.sort((a, b) => a.start - b.start);
}
