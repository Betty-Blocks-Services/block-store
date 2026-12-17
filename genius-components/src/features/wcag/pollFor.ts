export interface PollForArgs<T> {
  intervalMs: number;
  now: () => number;
  onTimeout: () => Error;
  probe: () => T | null;
  sleep: (ms: number) => Promise<void>;
  timeoutMs: number;
}

export const pollFor = async <T>({
  intervalMs,
  now,
  onTimeout,
  probe,
  sleep,
  timeoutMs,
}: PollForArgs<T>): Promise<T> => {
  const deadline = now() + timeoutMs;

  for (;;) {
    const value = probe();

    if (value !== null) return value;

    if (now() >= deadline) throw onTimeout();

    await sleep(intervalMs);
  }
};

export const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
