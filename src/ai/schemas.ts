import { z } from 'zod';
import { Schema } from 'firebase/ai';
const evidence = z.object({
  quote: z.string().max(500),
  verified: z.boolean().optional(),
});
export const analysisSchema = z.object({
  summary: z.string().default(''),
  findings: z
    .array(
      z.object({
        label: z.string(),
        value: z.string(),
        evidence: evidence.optional(),
      }),
    )
    .default([]),
  deadlines: z
    .array(
      z.object({
        description: z.string(),
        dateText: z.string().optional(),
        established: z.boolean().default(false),
        evidence: evidence.optional(),
      }),
    )
    .default([]),
  actionPlan: z
    .array(
      z.object({
        title: z.string(),
        detail: z.string(),
        basis: z
          .enum(['document', 'general_guidance'])
          .default('general_guidance'),
        priority: z.number().min(1).max(3).default(2),
        evidence: evidence.optional(),
      }),
    )
    .default([]),
  possibleIssues: z
    .array(
      z.object({
        issue: z.string(),
        reasoning: z.string(),
        confidence: z.enum(['low', 'medium', 'high']).default('low'),
        evidence: evidence.optional(),
      }),
    )
    .default([]),
  questionsToAsk: z.array(z.string()).default([]),
  letter: z.object({ subject: z.string(), body: z.string() }).optional(),
  caveats: z.array(z.string()).default([]),
});
export type AnalysisResult = z.infer<typeof analysisSchema>;
const s = () => Schema.string();
const ev = Schema.object({ properties: { quote: s() } });
const obj = (
  properties: Record<string, Schema>,
  optionalProperties: string[] = [],
) => Schema.object({ properties, optionalProperties });
const arr = (items: Schema) => Schema.array({ items });
export const firebaseAnalysisSchema = obj(
  {
    summary: s(),
    findings: arr(obj({ label: s(), value: s(), evidence: ev }, ['evidence'])),
    deadlines: arr(
      obj(
        {
          description: s(),
          dateText: s(),
          established: Schema.boolean(),
          evidence: ev,
        },
        ['dateText', 'evidence'],
      ),
    ),
    actionPlan: arr(
      obj(
        {
          title: s(),
          detail: s(),
          basis: Schema.enumString({ enum: ['document', 'general_guidance'] }),
          priority: Schema.integer(),
          evidence: ev,
        },
        ['evidence'],
      ),
    ),
    possibleIssues: arr(
      obj(
        {
          issue: s(),
          reasoning: s(),
          confidence: Schema.enumString({ enum: ['low', 'medium', 'high'] }),
          evidence: ev,
        },
        ['evidence'],
      ),
    ),
    questionsToAsk: arr(s()),
    letter: obj({ subject: s(), body: s() }),
    caveats: arr(s()),
  },
  ['letter'],
);
export function parseJSON(text: string): unknown {
  return JSON.parse(
    text
      .trim()
      .replace(/^```(?:json)?\s*/, '')
      .replace(/\s*```$/, ''),
  );
}
