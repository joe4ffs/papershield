import { z } from 'zod';
import { detectLocal, localReady } from './localRaw';
import { detectPatterns } from '../privacy/patterns';
import { mergeDetections } from '../privacy/merge';
import { redact } from '../privacy/redact';
import { entityTypes } from '../privacy/types';
const truthSchema = z.array(
  z.object({ type: z.enum(entityTypes), value: z.string() }),
);
export interface Evaluation {
  at: string;
  browser: string;
  durationMs: number;
  incompleteSamples: number;
  counts: Record<string, { total: number; pattern: number; combined: number }>;
}
export async function evaluateLocal(
  onProgress: (message: string) => void,
): Promise<Evaluation> {
  if (!localReady()) throw new Error('Enable the private model first.');
  const start = performance.now();
  const result: Evaluation = {
    at: new Date().toISOString(),
    browser: navigator.userAgent,
    durationMs: 0,
    incompleteSamples: 0,
    counts: {},
  };
  for (const id of ['insurance-denial', 'medical-bill', 'rental-notice']) {
    const [documentResponse, truthResponse] = await Promise.all([
      fetch(`/samples/${id}.txt`),
      fetch(`/samples/${id}.truth.json`),
    ]);
    if (!documentResponse.ok || !truthResponse.ok)
      throw new Error('Synthetic evaluation files unavailable.');
    const text = await documentResponse.text();
    const truth = truthSchema.parse(await truthResponse.json());
    const patterns = detectPatterns(text);
    const local = await detectLocal(
      text,
      (message) => onProgress(`${id}: ${message}`),
      'diagnostic',
    );
    if (local.incomplete) result.incompleteSamples++;
    const patternText = redact(
      text,
      mergeDetections(patterns),
    ).text.toLowerCase();
    const combinedText = redact(
      text,
      mergeDetections([...patterns, ...local.detections]),
    ).text.toLowerCase();
    for (const item of truth) {
      const count = (result.counts[item.type] ??= {
        total: 0,
        pattern: 0,
        combined: 0,
      });
      count.total++;
      if (!patternText.includes(item.value.toLowerCase())) count.pattern++;
      if (!combinedText.includes(item.value.toLowerCase())) count.combined++;
    }
  }
  result.durationMs = performance.now() - start;
  return result;
}
