import { z } from 'zod';
import { entityTypes } from '../privacy/types';
export const liteSchema = z.object({
  summary: z.string(),
  findings: z
    .array(z.object({ label: z.string(), value: z.string() }))
    .default([]),
  nextSteps: z.array(z.string()).default([]),
  questions: z.array(z.string()).default([]),
});
const entities = z.object({
  entities: z.array(z.object({ text: z.string(), type: z.enum(entityTypes) })),
});
const classify = z.object({
  kind: z.enum(['us_healthcare_billing', 'rental_notice', 'unsupported']),
});
const probe = z.object({ status: z.string() });
export function localConstraint(stage: string): object | undefined {
  const schema =
    stage === 'detect'
      ? entities
      : stage === 'classify'
        ? classify
        : stage === 'local_lite_analysis'
          ? liteSchema
          : stage === 'lab'
            ? probe
            : undefined;
  return schema ? z.toJSONSchema(schema) : undefined;
}
