import { describe, expect, test } from 'bun:test';

import { expectConsoleError } from '../../../../scripts/test-preload';
import { createLoopDetector } from '../loopDetector';

describe('createLoopDetector', () => {
  test('never throws while pos keeps advancing', () => {
    const detector = createLoopDetector(3);

    for (let pos = 0; pos < 20; pos += 1) {
      expect(() => detector.check(pos, 'a')).not.toThrow();
    }
  });

  test('does not throw while the stall count stays at or below the threshold', () => {
    const detector = createLoopDetector(3);

    detector.check(5, 'a');
    detector.check(5, 'a');
    detector.check(5, 'a');

    expect(() => detector.check(5, 'a')).not.toThrow();
  });

  test('throws once the stall count exceeds the threshold', () => {
    const detector = createLoopDetector(3);

    detector.check(5, 'a');
    detector.check(5, 'a');
    detector.check(5, 'a');
    detector.check(5, 'a');

    expectConsoleError(/Infinite loop detected/);

    expect(() => detector.check(5, 'a')).toThrow(/Infinite loop detected/);
  });

  test('reports the offending position and character in the thrown message', () => {
    const detector = createLoopDetector(3);

    detector.check(7, 'x');
    detector.check(7, 'x');
    detector.check(7, 'x');
    detector.check(7, 'x');

    expectConsoleError(/Infinite loop detected/);

    let caught: Error | undefined;

    try {
      detector.check(7, 'x');
    } catch (error) {
      caught = error as Error;
    }

    expect(caught?.message).toContain('"x"');
    expect(caught?.message).toContain('7');
  });

  test('advancing pos resets the stall count, avoiding a throw it would otherwise hit', () => {
    const detector = createLoopDetector(3);

    detector.check(5, 'a');
    detector.check(5, 'a');
    detector.check(5, 'a');
    detector.check(6, 'b');
    detector.check(6, 'b');
    detector.check(6, 'b');

    expect(() => detector.check(6, 'b')).not.toThrow();
  });

  test('uses a default threshold of 50 stalls when none is given', () => {
    const detector = createLoopDetector();

    for (let i = 0; i < 51; i += 1) {
      detector.check(5, 'a');
    }

    expectConsoleError(/Infinite loop detected/);

    expect(() => detector.check(5, 'a')).toThrow(/Infinite loop detected/);
  });
});
