import { expect, it } from 'vitest';
import { reducer, type State } from './store';
import { detection } from '../privacy/patterns';
import {
  mintApprovedPayload,
  assertReviewedPayload,
} from '../privacy/leakCheck';

it('archives only coarse completed metadata and clears all sensitive session fields', () => {
  const base = reducer({ session: 0 } as State, { type: 'clear' });
  const finished = {
    ...base,
    raw: 'PRIVATE_RAW',
    letterDraft: 'PRIVATE_LETTER',
    completedAt: 123,
    synthetic: true,
    completedActions: [1],
  };
  const next = reducer(finished, { type: 'new-session' });
  expect(next.raw).toBe('');
  expect(next.letterDraft).toBeUndefined();
  expect(next.approved).toEqual([]);
  expect(next.history).toEqual([
    { id: base.session, completedAt: 123, kind: base.kind, synthetic: true },
  ]);
  expect(JSON.stringify(next)).not.toContain('PRIVATE_');
  expect(reducer(next, { type: 'clear' }).history).toBeUndefined();
});
it('invalidates results and letters after redaction edits while retaining genuine approval receipts', async () => {
  const base = reducer({ session: 0 } as State, { type: 'clear' });
  const detections = [detection('Jordan Example', 'Jordan', 'PERSON', 'user')];
  const payload = await mintApprovedPayload('[PERSON_1] Example', detections);
  const finished = {
    ...base,
    step: 'results' as const,
    raw: 'Jordan Example',
    detections,
    approved: [payload],
    outcome: { source: 'IN_CLOUD' as const, lite: false },
    letterDraft: 'draft',
    letterReviewed: true,
    completedActions: [0],
  };
  detections[0]!.value = 'Example';
  expect(() => assertReviewedPayload(payload)).not.toThrow();
  const edited = reducer(finished, {
    type: 'patch',
    patch: { detections: [...detections] },
  });
  expect(edited.step).toBe('flight');
  expect(edited.outcome).toBeUndefined();
  expect(edited.letterDraft).toBeUndefined();
  expect(edited.letterReviewed).toBe(false);
  expect(edited.completedActions).toEqual([]);
  expect(edited.approved).toEqual([payload]);
  const rawChanged = reducer(finished, {
    type: 'patch',
    patch: { raw: 'A different document' },
  });
  expect(rawChanged.step).toBe('add');
  expect(rawChanged.approved).toEqual([]);
});

it('rejects a stale asynchronous file result after clearing the workspace', () => {
  const original: State = {
    step: 'add',
    raw: 'Private document',
    detections: [],
    approved: [],
    patternOnly: true,
    incomplete: false,
    kind: 'rental_notice',
    jurisdiction: 'United States',
    session: 0,
  };
  const cleared = reducer(original, { type: 'clear' });
  const late = reducer(cleared, {
    type: 'patch',
    session: 0,
    patch: { raw: 'Old file contents', kind: 'rental_notice' },
  });
  expect(late.raw).toBe('');
  expect(late.kind).toBe('us_healthcare_billing');
  expect(
    reducer(late, { type: 'patch', session: 1, patch: { raw: 'New file' } })
      .raw,
  ).toBe('New file');
});
