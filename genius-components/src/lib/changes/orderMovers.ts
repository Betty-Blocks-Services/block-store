export interface OrderMover {
  key: string;
  nextPosition: number;
  previousPosition: number;
}

const longestCommonSubsequence = (
  previous: string[],
  next: string[],
): Set<string> => {
  const table: number[][] = Array.from({ length: previous.length + 1 }, () =>
    new Array<number>(next.length + 1).fill(0),
  );

  previous.forEach((previousKey, row) => {
    next.forEach((nextKey, column) => {
      table[row + 1][column + 1] =
        previousKey === nextKey
          ? table[row][column] + 1
          : Math.max(table[row][column + 1], table[row + 1][column]);
    });
  });

  const kept = new Set<string>();
  let row = previous.length;
  let column = next.length;

  while (row > 0 && column > 0) {
    if (previous[row - 1] === next[column - 1]) {
      kept.add(previous[row - 1]);
      row -= 1;
      column -= 1;
    } else if (table[row - 1][column] >= table[row][column - 1]) {
      row -= 1;
    } else {
      column -= 1;
    }
  }

  return kept;
};

export const computeOrderMovers = (
  previous: string[],
  next: string[],
): OrderMover[] => {
  const kept = longestCommonSubsequence(previous, next);
  const previousIndex = new Map(previous.map((key, index) => [key, index]));

  return next
    .map((key, index) => ({
      key,
      nextPosition: index + 1,
      previousPosition: (previousIndex.get(key) ?? -1) + 1,
    }))
    .filter((mover) => !kept.has(mover.key));
};

export const computeDisplacedOrder = (
  previous: string[],
  next: string[],
): OrderMover[] => {
  const previousIndex = new Map(previous.map((key, index) => [key, index]));

  return next
    .map((key, index) => ({
      key,
      nextPosition: index + 1,
      previousPosition: (previousIndex.get(key) ?? -1) + 1,
    }))
    .filter((mover) => mover.previousPosition !== mover.nextPosition);
};
