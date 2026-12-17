import { describe, expect, test } from 'bun:test';

import {
  cancelPendingFieldWrites,
  flushPendingFieldWrites,
  registerPendingFieldWrite,
} from '../pendingFieldWrites';

describe('pendingFieldWrites registration', () => {
  test('flushPendingFieldWrites calls flush on every registered entry', () => {
    let flushedA = 0;
    let flushedB = 0;

    const unregisterA = registerPendingFieldWrite({
      cancel: () => {},
      flush: () => {
        flushedA += 1;
      },
    });
    const unregisterB = registerPendingFieldWrite({
      cancel: () => {},
      flush: () => {
        flushedB += 1;
      },
    });

    flushPendingFieldWrites();

    expect(flushedA).toBe(1);
    expect(flushedB).toBe(1);

    unregisterA();
    unregisterB();
  });

  test('cancelPendingFieldWrites calls cancel on every registered entry', () => {
    let cancelledA = 0;
    let cancelledB = 0;

    const unregisterA = registerPendingFieldWrite({
      cancel: () => {
        cancelledA += 1;
      },
      flush: () => {},
    });
    const unregisterB = registerPendingFieldWrite({
      cancel: () => {
        cancelledB += 1;
      },
      flush: () => {},
    });

    cancelPendingFieldWrites();

    expect(cancelledA).toBe(1);
    expect(cancelledB).toBe(1);

    unregisterA();
    unregisterB();
  });

  test('unregister removes the entry so later flushes skip it', () => {
    let flushed = 0;

    const unregister = registerPendingFieldWrite({
      cancel: () => {},
      flush: () => {
        flushed += 1;
      },
    });

    unregister();
    flushPendingFieldWrites();

    expect(flushed).toBe(0);
  });

  test('calling unregister twice is a no-op the second time', () => {
    let flushed = 0;

    const unregister = registerPendingFieldWrite({
      cancel: () => {},
      flush: () => {
        flushed += 1;
      },
    });

    unregister();
    unregister();
    flushPendingFieldWrites();

    expect(flushed).toBe(0);
  });

  test('a flush handler may unregister itself mid-iteration without affecting sibling flushes', () => {
    let flushedOther = 0;
    const selfRef: { current?: () => void } = {};

    selfRef.current = registerPendingFieldWrite({
      cancel: () => {},
      flush: () => {
        selfRef.current?.();
      },
    });
    const unregisterOther = registerPendingFieldWrite({
      cancel: () => {},
      flush: () => {
        flushedOther += 1;
      },
    });

    flushPendingFieldWrites();

    expect(flushedOther).toBe(1);

    unregisterOther();
  });

  test('flushPendingFieldWrites is a no-op when nothing is registered', () => {
    expect(() => flushPendingFieldWrites()).not.toThrow();
  });

  test('cancelPendingFieldWrites is a no-op when nothing is registered', () => {
    expect(() => cancelPendingFieldWrites()).not.toThrow();
  });
});
