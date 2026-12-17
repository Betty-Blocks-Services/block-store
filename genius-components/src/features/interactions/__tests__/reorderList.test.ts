import { describe, expect, test } from 'bun:test';

import {
  moveItem,
  reconcileRowIds,
  reorderRowsInLockstep,
} from '../reorderList';

describe('moveItem', () => {
  test('moves an item down the list', () => {
    expect(moveItem(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
  });

  test('moves an item up the list', () => {
    expect(moveItem(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b']);
  });

  test('returns a new array with the same order when fromIndex equals toIndex', () => {
    const list = ['a', 'b', 'c'];
    const result = moveItem(list, 1, 1);

    expect(result).toEqual(list);
    expect(result).not.toBe(list);
  });

  test('returns a new array unchanged when fromIndex is out of bounds', () => {
    const list = ['a', 'b', 'c'];

    expect(moveItem(list, -1, 1)).toEqual(list);
    expect(moveItem(list, 3, 1)).toEqual(list);
  });

  test('returns a new array unchanged when toIndex is out of bounds', () => {
    const list = ['a', 'b', 'c'];

    expect(moveItem(list, 0, -1)).toEqual(list);
    expect(moveItem(list, 0, 3)).toEqual(list);
  });

  test('does not mutate the original list', () => {
    const list = ['a', 'b', 'c'];
    moveItem(list, 0, 2);

    expect(list).toEqual(['a', 'b', 'c']);
  });
});

describe('reorderRowsInLockstep', () => {
  test('applies the same move to both the items and the rowIds', () => {
    const items = ['alpha', 'beta', 'gamma'];
    const rowIds = ['row-1', 'row-2', 'row-3'];

    const result = reorderRowsInLockstep(items, rowIds, 0, 2);

    expect(result.items).toEqual(['beta', 'gamma', 'alpha']);
    expect(result.rowIds).toEqual(['row-2', 'row-3', 'row-1']);
  });

  test('keeps each item paired with the same rowId it had before the move', () => {
    const items = ['alpha', 'beta', 'gamma'];
    const rowIds = ['row-1', 'row-2', 'row-3'];

    const result = reorderRowsInLockstep(items, rowIds, 2, 0);

    expect(result.items.map((item, i) => [item, result.rowIds[i]])).toEqual([
      ['gamma', 'row-3'],
      ['alpha', 'row-1'],
      ['beta', 'row-2'],
    ]);
  });

  test('is a no-op pairing when fromIndex equals toIndex', () => {
    const items = ['alpha', 'beta'];
    const rowIds = ['row-1', 'row-2'];

    const result = reorderRowsInLockstep(items, rowIds, 1, 1);

    expect(result.items).toEqual(items);
    expect(result.rowIds).toEqual(rowIds);
  });
});

describe('reconcileRowIds', () => {
  test('returns the same array reference when the length is already correct', () => {
    const previousIds = ['row-1', 'row-2'];

    expect(reconcileRowIds(previousIds, 2, () => 'unused')).toBe(previousIds);
  });

  test('appends freshly created ids when the target length grows', () => {
    const previousIds = ['row-1'];
    let nextId = 0;
    const createId = (): string => `generated-${(nextId += 1)}`;

    expect(reconcileRowIds(previousIds, 3, createId)).toEqual([
      'row-1',
      'generated-1',
      'generated-2',
    ]);
  });

  test('truncates extra ids when the target length shrinks, keeping the surviving prefix', () => {
    const previousIds = ['row-1', 'row-2', 'row-3'];

    expect(reconcileRowIds(previousIds, 1, () => 'unused')).toEqual(['row-1']);
  });

  test('does not mutate the previous ids array', () => {
    const previousIds = ['row-1'];
    reconcileRowIds(previousIds, 3, () => 'generated');

    expect(previousIds).toEqual(['row-1']);
  });
});
