import { expect, it } from 'vitest';
import { reducer, type State } from './store';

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
