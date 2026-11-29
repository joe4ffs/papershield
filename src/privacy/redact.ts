import { selectedSpans } from './merge';
import type { Detection, RedactedDoc } from './types';
export function redact(text: string, detections: Detection[]): RedactedDoc {
  const byPlaceholder: Record<string, string> = {};
  let cursor = 0;
  let result = '';
  for (const s of selectedSpans(detections)) {
    result += text.slice(cursor, s.start) + s.detection.placeholder;
    byPlaceholder[s.detection.placeholder] = s.detection.value;
    cursor = s.end;
  }
  return {
    text: result + text.slice(cursor),
    map: { byPlaceholder },
    detections,
  };
}
