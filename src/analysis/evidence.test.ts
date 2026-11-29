import { it, expect } from 'vitest';
import { analysisSchema, parseJSON } from '../ai/schemas';
import { verifyEvidence } from './verifyEvidence';
import { actualSource } from '../ai/source';
it('does not turn a quoted notice date into a deadline', () => {
  const r = analysisSchema.parse({
    deadlines: [
      {
        description: 'Must pay',
        dateText: 'November 12, 2026',
        established: true,
        evidence: { quote: 'Notice date: November 12, 2026' },
      },
    ],
  });
  expect(
    verifyEvidence(r, 'Notice date: November 12, 2026').deadlines[0]
      ?.established,
  ).toBe(false);
});
it('accepts partial structured output', () =>
  expect(analysisSchema.parse({ summary: 'hello' }).actionPlan).toEqual([]));
it('rejects malformed JSON', () => expect(() => parseJSON('{oops')).toThrow());
it('parses fenced JSON', () =>
  expect(parseJSON('```json\n{"summary":"ok"}\n```')).toEqual({
    summary: 'ok',
  }));
it('downgrades fabricated evidence and dates', () => {
  const result = analysisSchema.parse({
    actionPlan: [
      {
        title: 'Appeal',
        detail: 'Appeal now',
        basis: 'document',
        evidence: { quote: 'not in source', verified: true },
      },
    ],
    deadlines: [
      {
        description: 'Pay immediately',
        dateText: 'December 4',
        established: true,
        evidence: { quote: 'Pay by December 2.', verified: true },
      },
    ],
  });
  const checked = verifyEvidence(result, 'Pay by December 2.');
  expect(checked.actionPlan[0]?.basis).toBe('general_guidance');
  expect(checked.deadlines[0]?.established).toBe(false);
  expect(checked.deadlines[0]?.dateText).toBeUndefined();
});
it('normalizes typography and returns the actual contiguous source quote', () => {
  const r = analysisSchema.parse({
    findings: [
      { label: 'Fact', value: 'A', evidence: { quote: 'A real quote.' } },
      { label: 'Near', value: 'B', evidence: { quote: 'a real quote.' } },
    ],
  });
  expect(
    verifyEvidence(r, 'A real quote.').findings.map(
      (f) => f.evidence?.verified,
    ),
  ).toEqual([true, true]);
  expect(verifyEvidence(r, 'A real quote.').findings[1]?.evidence?.quote).toBe(
    'A real quote.',
  );
});
it('accepts line-wrapped deadline wording without changing the date', () => {
  const r = analysisSchema.parse({
    deadlines: [
      {
        description: 'Appeal window',
        dateText: 'within 180 days',
        established: true,
        evidence: { quote: 'Request review within 180 days of this notice.' },
      },
    ],
  });
  const checked = verifyEvidence(
    r,
    'Request review within\n180 days of this notice.',
  );
  expect(checked.deadlines[0]?.established).toBe(true);
  expect(checked.deadlines[0]?.evidence?.quote).toBe(
    'Request review within\n180 days of this notice.',
  );
  expect(
    verifyEvidence(r, 'Request review within 30 days of this notice.')
      .deadlines[0]?.established,
  ).toBe(false);
});
it('maps actual SDK enum values, never assumes a requested source', () => {
  expect(actualSource('on_device')).toBe('ON_DEVICE');
  expect(actualSource('in_cloud')).toBe('IN_CLOUD');
  expect(actualSource(undefined)).toBe('unknown');
  expect(actualSource('ONLY_ON_DEVICE')).toBe('unknown');
});
