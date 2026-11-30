import { expect, it } from 'vitest';
import { metrics } from './metrics';
import { reducer } from '../../state/store';
import { detection } from '../../privacy/patterns';
import type { AuditEvent } from '../../privacy/audit';
const state = reducer({ session: 0 } as never, { type: 'clear' });
it('counts SDK execution sources, excludes diagnostic/setup/failure, and bounds completed actions', () => {
  const event: AuditEvent = {
    id: 'a',
    ts: 1,
    stage: 'classify',
    requestedMode: 'PREFER_ON_DEVICE',
    actualSource: 'IN_CLOUD',
    durationMs: 1,
    inputChars: 20,
    ok: true,
  };
  const data = metrics({ ...state, completedActions: [0, 0, 999] }, [
    event,
    { ...event, scope: 'diagnostic' },
    { ...event, stage: 'model_setup' },
    { ...event, ok: false },
    { ...event, actualSource: 'ON_DEVICE' },
  ]);
  expect(data.local).toBe(1);
  expect(data.cloud).toBe(1);
  expect(data.done).toBe(0);
});
it('distinguishes unique selected values, retained values and occurrences', () => {
  const first = detection('Jordan Jordan', 'Jordan', 'PERSON', 'user');
  const second = {
    ...detection('Example', 'Example', 'ORG', 'user'),
    enabled: false,
  };
  const data = metrics({ ...state, detections: [first, second] }, []);
  expect(data.selected).toBe(1);
  expect(data.retained).toBe(1);
  expect(data.occurrences).toBe(3);
});
