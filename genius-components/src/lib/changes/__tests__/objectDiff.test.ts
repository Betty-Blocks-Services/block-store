import { describe, expect, test } from 'bun:test';

import { diffObjectProperties } from '@/lib/changes/objectDiff';

describe('diffObjectProperties: empty and unchanged inputs', () => {
  test('two empty objects report no diffs', () => {
    expect(diffObjectProperties({}, {})).toEqual([]);
  });

  test('identical objects report no diffs', () => {
    expect(diffObjectProperties({ a: 1, b: 'x' }, { a: 1, b: 'x' })).toEqual(
      [],
    );
  });

  test('property order does not affect equality', () => {
    expect(diffObjectProperties({ a: 1, b: 2 }, { b: 2, a: 1 })).toEqual([]);
  });
});

describe('diffObjectProperties: additions and removals', () => {
  test('a key present only in next is reported as added', () => {
    expect(diffObjectProperties({}, { a: 1 })).toEqual([
      { key: 'a', kind: 'added', next: 1 },
    ]);
  });

  test('a key present only in previous is reported as removed', () => {
    expect(diffObjectProperties({ a: 1 }, {})).toEqual([
      { key: 'a', kind: 'removed', previous: 1 },
    ]);
  });

  test('a key explicitly set to undefined as an own property is reported as modified, not removed', () => {
    const diffs = diffObjectProperties({ a: 1 }, { a: undefined });

    expect(diffs).toEqual([
      { key: 'a', kind: 'modified', next: undefined, previous: 1 },
    ]);
  });
});

describe('diffObjectProperties: modifications', () => {
  test('a changed scalar value is reported as modified', () => {
    expect(diffObjectProperties({ a: 1 }, { a: 2 })).toEqual([
      { key: 'a', kind: 'modified', next: 2, previous: 1 },
    ]);
  });

  test('deep-equal nested objects are not reported as modified', () => {
    expect(
      diffObjectProperties(
        { a: { nested: [1, 2] } },
        { a: { nested: [1, 2] } },
      ),
    ).toEqual([]);
  });

  test('structurally different nested objects are reported as modified', () => {
    const diffs = diffObjectProperties(
      { a: { nested: [1, 2] } },
      { a: { nested: [1, 3] } },
    );

    expect(diffs.length).toBe(1);
    expect(diffs[0].kind).toBe('modified');
  });
});

describe('diffObjectProperties: excludeKeys', () => {
  test('excluded keys are omitted even when added, removed, or modified', () => {
    const diffs = diffObjectProperties(
      { a: 1, secret: 'old', stays: true },
      { a: 2, secret: 'new', stays: true },
      ['secret'],
    );

    expect(diffs).toEqual([
      { key: 'a', kind: 'modified', next: 2, previous: 1 },
    ]);
  });

  test('an excluded key that only exists in one side is not reported as added or removed', () => {
    const diffs = diffObjectProperties({}, { hidden: true }, ['hidden']);

    expect(diffs).toEqual([]);
  });
});
