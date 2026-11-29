import { readFileSync } from 'node:fs';
import { cpus, totalmem } from 'node:os';
import { z } from 'zod';
import { detectPatterns, detection, normalize } from '../src/privacy/patterns';
import { mergeDetections } from '../src/privacy/merge';
import { redact } from '../src/privacy/redact';
import { entityTypes } from '../src/privacy/types';
const truthSchema = z.array(
  z.object({ type: z.enum(entityTypes), value: z.string() }),
);
const stats: Record<string, { found: number; total: number }> = {};
let total = 0;
let found = 0;
for (const id of ['insurance-denial', 'medical-bill', 'rental-notice']) {
  const text = readFileSync(`public/samples/${id}.txt`, 'utf8');
  const truth = truthSchema.parse(
    JSON.parse(readFileSync(`public/samples/${id}.truth.json`, 'utf8')),
  );
  const doc = redact(text, mergeDetections(detectPatterns(text)));
  for (const item of truth) {
    const match = !normalize(doc.text).includes(normalize(item.value));
    const stat = (stats[item.type] ??= { found: 0, total: 0 });
    stat.total++;
    total++;
    if (match) {
      stat.found++;
      found++;
    }
  }
  const oracle = redact(
    text,
    mergeDetections([
      ...detectPatterns(text),
      ...truth.map((t) => detection(text, t.value, t.type, 'local_ai')),
    ]),
  );
  if (truth.some((t) => normalize(oracle.text).includes(normalize(t.value))))
    throw new Error('Ground-truth oracle redaction failed');
}
console.log(
  JSON.stringify(
    {
      runAt: new Date().toISOString(),
      hardware: {
        cpu: cpus()[0]?.model,
        ramGB: Math.round(totalmem() / 1024 ** 3),
      },
      mode: 'deterministic patterns only; oracle is synthetic, NOT real Nano',
      found,
      total,
      stats,
    },
    null,
    2,
  ),
);
for (const [type, stat] of Object.entries(stats))
  if (
    ['EMAIL', 'PHONE', 'SSN', 'CARD', 'DOB', 'ID'].includes(type) &&
    stat.found !== stat.total
  )
    process.exitCode = 1;
