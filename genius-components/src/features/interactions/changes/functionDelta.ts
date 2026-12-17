import type { InteractionChangeHunkDelta } from './types';

const countLines = (text: string): Map<string, number> => {
  const counts = new Map<string, number>();

  if (text === '') {
    return counts;
  }

  text.split('\n').forEach((line) => {
    counts.set(line, (counts.get(line) ?? 0) + 1);
  });

  return counts;
};

export const computeInteractionFunctionDelta = (
  previous: string,
  next: string,
): InteractionChangeHunkDelta => {
  const previousCounts = countLines(previous);
  const nextCounts = countLines(next);
  const allLines = new Set([...previousCounts.keys(), ...nextCounts.keys()]);

  return [...allLines].reduce<InteractionChangeHunkDelta>(
    (delta, line) => {
      const previousCount = previousCounts.get(line) ?? 0;
      const nextCount = nextCounts.get(line) ?? 0;

      return {
        added: delta.added + Math.max(0, nextCount - previousCount),
        removed: delta.removed + Math.max(0, previousCount - nextCount),
      };
    },
    { added: 0, removed: 0 },
  );
};
