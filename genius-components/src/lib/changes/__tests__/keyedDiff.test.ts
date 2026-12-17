import { describe, expect, test } from 'bun:test';

import { diffKeyedItems } from '../keyedDiff';

interface Item {
  name: string;
  value: string;
}

const getKey = (item: Item): string => item.name;

describe('diffKeyedItems', () => {
  test('returns all-empty result for two empty arrays', () => {
    expect(diffKeyedItems<Item>([], [], getKey)).toEqual({
      added: [],
      modified: [],
      removed: [],
    });
  });

  test('detects items present only in nextItems as added', () => {
    const next = [{ name: 'a', value: '1' }];

    expect(diffKeyedItems<Item>([], next, getKey)).toEqual({
      added: next,
      modified: [],
      removed: [],
    });
  });

  test('detects items present only in previousItems as removed', () => {
    const previous = [{ name: 'a', value: '1' }];

    expect(diffKeyedItems<Item>(previous, [], getKey)).toEqual({
      added: [],
      modified: [],
      removed: previous,
    });
  });

  test('detects items with the same key but different content as modified', () => {
    const previous = [{ name: 'a', value: '1' }];
    const next = [{ name: 'a', value: '2' }];

    expect(diffKeyedItems<Item>(previous, next, getKey)).toEqual({
      added: [],
      modified: [{ key: 'a', next: next[0], previous: previous[0] }],
      removed: [],
    });
  });

  test('treats structurally identical items with the same key as unchanged', () => {
    const previous = [{ name: 'a', value: '1' }];
    const next = [{ name: 'a', value: '1' }];

    expect(diffKeyedItems<Item>(previous, next, getKey)).toEqual({
      added: [],
      modified: [],
      removed: [],
    });
  });

  test('treats every occurrence of a duplicated key as added when none existed previously', () => {
    const next = [
      { name: 'a', value: '1' },
      { name: 'a', value: '2' },
    ];

    const result = diffKeyedItems<Item>([], next, getKey);

    expect(result.added).toHaveLength(2);
    expect(result.added).toEqual(next);
  });

  test('matches duplicate keys in previousItems by occurrence order, removing only the surplus', () => {
    const previous = [
      { name: 'a', value: '1' },
      { name: 'a', value: '2' },
    ];
    const next = [{ name: 'a', value: '1' }];

    expect(diffKeyedItems<Item>(previous, next, getKey)).toEqual({
      added: [],
      modified: [],
      removed: [{ name: 'a', value: '2' }],
    });
  });

  test('matches duplicate keys in nextItems by occurrence order, adding only the surplus', () => {
    const previous = [{ name: 'a', value: '1' }];
    const next = [
      { name: 'a', value: '1' },
      { name: 'a', value: '2' },
    ];

    expect(diffKeyedItems<Item>(previous, next, getKey)).toEqual({
      added: [{ name: 'a', value: '2' }],
      modified: [],
      removed: [],
    });
  });

  test('matches duplicate keys present in both arrays by occurrence order', () => {
    const previous = [
      { name: 'a', value: '1' },
      { name: 'a', value: '3' },
    ];
    const next = [
      { name: 'a', value: '2' },
      { name: 'a', value: '3' },
    ];

    expect(diffKeyedItems<Item>(previous, next, getKey)).toEqual({
      added: [],
      modified: [
        {
          key: 'a',
          next: { name: 'a', value: '2' },
          previous: { name: 'a', value: '1' },
        },
      ],
      removed: [],
    });
  });

  test('handles a mix of added, removed and modified items in one call', () => {
    const previous = [
      { name: 'keep', value: 'same' },
      { name: 'change', value: 'old' },
      { name: 'gone', value: 'bye' },
    ];
    const next = [
      { name: 'keep', value: 'same' },
      { name: 'change', value: 'new' },
      { name: 'fresh', value: 'hi' },
    ];

    expect(diffKeyedItems<Item>(previous, next, getKey)).toEqual({
      added: [{ name: 'fresh', value: 'hi' }],
      modified: [
        {
          key: 'change',
          next: { name: 'change', value: 'new' },
          previous: { name: 'change', value: 'old' },
        },
      ],
      removed: [{ name: 'gone', value: 'bye' }],
    });
  });
});
