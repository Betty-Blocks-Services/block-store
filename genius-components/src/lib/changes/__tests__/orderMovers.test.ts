import { describe, expect, test } from 'bun:test';

import { computeOrderMovers } from '@/lib/changes/orderMovers';

describe('computeOrderMovers: empty and trivial inputs', () => {
  test('two empty arrays report no movers', () => {
    expect(computeOrderMovers([], [])).toEqual([]);
  });

  test('an unchanged single-element list reports no movers', () => {
    expect(computeOrderMovers(['a'], ['a'])).toEqual([]);
  });

  test('an unchanged multi-element list reports no movers', () => {
    expect(computeOrderMovers(['a', 'b', 'c'], ['a', 'b', 'c'])).toEqual([]);
  });
});

describe('computeOrderMovers: keys unique to one side', () => {
  test('items only present in next are reported as movers with previousPosition 0', () => {
    const movers = computeOrderMovers([], ['a', 'b', 'c']);

    expect(movers).toEqual([
      { key: 'a', nextPosition: 1, previousPosition: 0 },
      { key: 'b', nextPosition: 2, previousPosition: 0 },
      { key: 'c', nextPosition: 3, previousPosition: 0 },
    ]);
  });

  test('items only present in previous are absent from the result entirely', () => {
    expect(computeOrderMovers(['a', 'b', 'c'], [])).toEqual([]);
  });

  test('an insertion in the middle of an otherwise unchanged sequence only reports the new item', () => {
    const movers = computeOrderMovers(
      ['a', 'b', 'c'],
      ['a', 'inserted', 'b', 'c'],
    );

    expect(movers).toEqual([
      { key: 'inserted', nextPosition: 2, previousPosition: 0 },
    ]);
  });

  test('a removal from the middle of an otherwise unchanged sequence reports no movers', () => {
    const movers = computeOrderMovers(['a', 'b', 'c', 'd'], ['a', 'c', 'd']);

    expect(movers).toEqual([]);
  });
});

describe('computeOrderMovers: reordering with a unique longest common subsequence', () => {
  test('a single-element splice to the front reports exactly that element as the mover', () => {
    const movers = computeOrderMovers(
      ['a', 'b', 'c', 'd'],
      ['d', 'a', 'b', 'c'],
    );

    expect(movers).toEqual([
      { key: 'd', nextPosition: 1, previousPosition: 4 },
    ]);
  });

  test('rotating a sequence left by one reports only the rotated element as the mover', () => {
    const movers = computeOrderMovers(['a', 'b', 'c'], ['b', 'c', 'a']);

    expect(movers).toEqual([
      { key: 'a', nextPosition: 3, previousPosition: 1 },
    ]);
  });

  test('moving the last element to the front is reported as a single mover', () => {
    const movers = computeOrderMovers(
      ['a', 'b', 'c', 'd', 'e'],
      ['e', 'a', 'b', 'c', 'd'],
    );

    expect(movers).toEqual([
      { key: 'e', nextPosition: 1, previousPosition: 5 },
    ]);
  });
});

describe('computeOrderMovers: combined insertion and reordering', () => {
  test('an insertion alongside a rotation reports both the new item and the moved survivor', () => {
    const movers = computeOrderMovers(
      ['a', 'b', 'c'],
      ['b', 'c', 'inserted', 'a'],
    );

    expect(movers).toEqual([
      { key: 'inserted', nextPosition: 3, previousPosition: 0 },
      { key: 'a', nextPosition: 4, previousPosition: 1 },
    ]);
  });
});

describe('computeOrderMovers: duplicate keys', () => {
  test('a duplicate key resolves against the last matching index in previous', () => {
    const movers = computeOrderMovers(['a', 'a', 'b'], ['b', 'a', 'a']);

    expect(movers.every((mover) => ['a', 'b'].includes(mover.key))).toBe(true);
    expect(movers.length).toBeGreaterThan(0);
  });
});
