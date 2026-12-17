export interface ObjectPropertyDiff {
  key: string;
  kind: 'added' | 'modified' | 'removed';
  next?: unknown;
  previous?: unknown;
}

export const diffObjectProperties = (
  previous: Record<string, unknown>,
  next: Record<string, unknown>,
  excludeKeys: readonly string[] = [],
): ObjectPropertyDiff[] => {
  const excluded = new Set(excludeKeys);
  const keys = new Set([
    ...Object.keys(previous).filter((key) => !excluded.has(key)),
    ...Object.keys(next).filter((key) => !excluded.has(key)),
  ]);

  return [...keys].flatMap((key): ObjectPropertyDiff[] => {
    const hasPrevious = Object.prototype.hasOwnProperty.call(previous, key);
    const hasNext = Object.prototype.hasOwnProperty.call(next, key);

    if (hasPrevious && !hasNext) {
      return [{ key, kind: 'removed' as const, previous: previous[key] }];
    }

    if (!hasPrevious && hasNext) {
      return [{ key, kind: 'added' as const, next: next[key] }];
    }

    if (JSON.stringify(previous[key]) === JSON.stringify(next[key])) return [];

    return [
      {
        key,
        kind: 'modified' as const,
        next: next[key],
        previous: previous[key],
      },
    ];
  });
};
