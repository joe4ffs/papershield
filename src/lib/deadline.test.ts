import { afterEach, expect, it, vi } from 'vitest';
import { withDeadline } from './deadline';
afterEach(() => vi.useRealTimers());
it('returns successful work and removes its deadline timer', async () => {
  vi.useFakeTimers();
  await expect(withDeadline(Promise.resolve('ready'), 60000)).resolves.toBe(
    'ready',
  );
  expect(vi.getTimerCount()).toBe(0);
});
it('bounds a stuck inference without pretending to cancel the underlying work', async () => {
  vi.useFakeTimers();
  let finish!: (value: string) => void;
  const work = new Promise<string>((resolve) => {
    finish = resolve;
  });
  const bounded = expect(withDeadline(work, 60000)).rejects.toThrow(
    'LocalInferenceTimeout',
  );
  await vi.advanceTimersByTimeAsync(60000);
  await bounded;
  finish('late response');
  await expect(work).resolves.toBe('late response');
});
