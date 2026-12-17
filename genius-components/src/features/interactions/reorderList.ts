export const moveItem = <T>(
  list: T[],
  fromIndex: number,
  toIndex: number,
): T[] => {
  const isOutOfBounds =
    fromIndex < 0 ||
    fromIndex >= list.length ||
    toIndex < 0 ||
    toIndex >= list.length;

  if (isOutOfBounds || fromIndex === toIndex) {
    return [...list];
  }

  const next = [...list];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);

  return next;
};

export interface ReorderedRows<T> {
  items: T[];
  rowIds: string[];
}

export const reorderRowsInLockstep = <T>(
  items: T[],
  rowIds: string[],
  fromIndex: number,
  toIndex: number,
): ReorderedRows<T> => ({
  items: moveItem(items, fromIndex, toIndex),
  rowIds: moveItem(rowIds, fromIndex, toIndex),
});

export const reconcileRowIds = (
  previousIds: string[],
  targetLength: number,
  createId: () => string,
): string[] => {
  if (previousIds.length === targetLength) return previousIds;

  if (previousIds.length > targetLength) {
    return previousIds.slice(0, targetLength);
  }

  const additionalIds = Array.from(
    { length: targetLength - previousIds.length },
    () => createId(),
  );

  return [...previousIds, ...additionalIds];
};
