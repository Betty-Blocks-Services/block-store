import { describe, expect, test } from 'bun:test';

import { pollFor, sleep } from '../pollFor';

const buildClock = (): {
  now: () => number;
  sleep: (ms: number) => Promise<void>;
} => {
  let current = 0;

  return {
    now: () => current,
    sleep: (ms) => {
      current += ms;

      return Promise.resolve();
    },
  };
};

describe('pollFor', () => {
  test('returns the first non-null probe without sleeping', async () => {
    const clock = buildClock();

    const value = await pollFor<string>({
      intervalMs: 10,
      now: clock.now,
      onTimeout: () => new Error('timed out'),
      probe: () => 'ready',
      sleep: clock.sleep,
      timeoutMs: 100,
    });

    expect(value).toBe('ready');
    expect(clock.now()).toBe(0);
  });

  test('keeps polling until the probe resolves', async () => {
    const clock = buildClock();
    let attempts = 0;

    const value = await pollFor<string>({
      intervalMs: 10,
      now: clock.now,
      onTimeout: () => new Error('timed out'),
      probe: () => {
        attempts += 1;

        return attempts < 3 ? null : 'ready';
      },
      sleep: clock.sleep,
      timeoutMs: 100,
    });

    expect(value).toBe('ready');
    expect(attempts).toBe(3);
    expect(clock.now()).toBe(20);
  });

  test('throws the supplied error once the deadline passes', async () => {
    const clock = buildClock();

    await expect(
      pollFor<string>({
        intervalMs: 10,
        now: clock.now,
        onTimeout: () => new Error('timed out'),
        probe: () => null,
        sleep: clock.sleep,
        timeoutMs: 25,
      }),
    ).rejects.toThrow('timed out');
  });
});

describe('sleep', () => {
  test('resolves after the given delay', async () => {
    const before = Date.now();

    await sleep(5);

    expect(Date.now() - before).toBeGreaterThanOrEqual(4);
  });
});
