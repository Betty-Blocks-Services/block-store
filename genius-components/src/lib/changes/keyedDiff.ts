export interface KeyedDiffResult<Item> {
  added: Item[];
  modified: { key: string; next: Item; previous: Item }[];
  removed: Item[];
}

export interface OccurrenceIndexed<Item> {
  item: Item;
  occurrenceIndex: number;
}

export interface IndexedKeyedDiffResult<Item> {
  added: OccurrenceIndexed<Item>[];
  modified: {
    key: string;
    next: Item;
    nextOccurrenceIndex: number;
    previous: Item;
  }[];
  removed: OccurrenceIndexed<Item>[];
}

const groupByKey = <Item>(
  items: Item[],
  getKey: (item: Item) => string,
): Map<string, Item[]> =>
  items.reduce((groups, item) => {
    const key = getKey(item);

    groups.set(key, [...(groups.get(key) ?? []), item]);

    return groups;
  }, new Map<string, Item[]>());

const withOccurrenceIndex = <Item>(
  items: Item[],
  getKey: (item: Item) => string,
): OccurrenceIndexed<Item>[] => {
  const seenCounts = new Map<string, number>();

  return items.map((item) => {
    const key = getKey(item);
    const occurrenceIndex = seenCounts.get(key) ?? 0;

    seenCounts.set(key, occurrenceIndex + 1);

    return { item, occurrenceIndex };
  });
};

export const diffKeyedItemsIndexed = <Item>(
  previousItems: Item[],
  nextItems: Item[],
  getKey: (item: Item) => string,
): IndexedKeyedDiffResult<Item> => {
  const previousGroups = groupByKey(previousItems, getKey);
  const nextGroups = groupByKey(nextItems, getKey);
  const previousWithIndex = withOccurrenceIndex(previousItems, getKey);
  const nextWithIndex = withOccurrenceIndex(nextItems, getKey);

  const added = nextWithIndex.filter(
    ({ item, occurrenceIndex }) =>
      occurrenceIndex >= (previousGroups.get(getKey(item))?.length ?? 0),
  );

  const removed = previousWithIndex.filter(
    ({ item, occurrenceIndex }) =>
      occurrenceIndex >= (nextGroups.get(getKey(item))?.length ?? 0),
  );

  const modified = nextWithIndex.reduce<
    {
      key: string;
      next: Item;
      nextOccurrenceIndex: number;
      previous: Item;
    }[]
  >((accumulator, { item, occurrenceIndex }) => {
    const key = getKey(item);
    const previous = previousGroups.get(key)?.[occurrenceIndex];

    if (previous === undefined) return accumulator;
    if (JSON.stringify(previous) === JSON.stringify(item)) return accumulator;

    return [
      ...accumulator,
      { key, next: item, nextOccurrenceIndex: occurrenceIndex, previous },
    ];
  }, []);

  return { added, modified, removed };
};

export const diffKeyedItems = <Item>(
  previousItems: Item[],
  nextItems: Item[],
  getKey: (item: Item) => string,
): KeyedDiffResult<Item> => {
  const { added, modified, removed } = diffKeyedItemsIndexed(
    previousItems,
    nextItems,
    getKey,
  );

  return {
    added: added.map(({ item }) => item),
    modified: modified.map(({ key, next, previous }) => ({
      key,
      next,
      previous,
    })),
    removed: removed.map(({ item }) => item),
  };
};
