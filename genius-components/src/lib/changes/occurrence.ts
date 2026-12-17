export const countMatching = <Item>(
  items: readonly Item[],
  key: string,
  getKey: (item: Item) => string,
): number => items.filter((item) => getKey(item) === key).length;

export const buildOccurrenceSuffix = (
  occurrenceIndex: number,
  groupSize: number,
): string => (groupSize <= 1 ? '' : `#${occurrenceIndex + 1}`);

export const findNthMatchIndex = <Item>(
  items: readonly Item[],
  predicate: (item: Item) => boolean,
  occurrenceIndex: number,
): number => {
  const matchIndices = items.reduce<number[]>(
    (indices, item, index) => (predicate(item) ? [...indices, index] : indices),
    [],
  );

  return matchIndices[occurrenceIndex] ?? -1;
};

export const findNthMatch = <Item>(
  items: readonly Item[],
  predicate: (item: Item) => boolean,
  occurrenceIndex: number,
): Item | undefined => {
  const index = findNthMatchIndex(items, predicate, occurrenceIndex);

  return index === -1 ? undefined : items[index];
};

export const removeNthMatch = <Item>(
  items: readonly Item[],
  predicate: (item: Item) => boolean,
  occurrenceIndex: number,
): Item[] => {
  const index = findNthMatchIndex(items, predicate, occurrenceIndex);

  if (index === -1) return [...items];

  return [...items.slice(0, index), ...items.slice(index + 1)];
};
