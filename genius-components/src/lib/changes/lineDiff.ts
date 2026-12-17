export interface LineDiffOp {
  kind: 'equal' | 'add' | 'remove';
  text: string;
}

export interface LineHunk {
  addedLines: string[];
  endOpIndex: number;
  modifiedStartLine: number;
  originalStartLine: number;
  removedLines: string[];
  startOpIndex: number;
}

const splitLines = (text: string): string[] => text.split('\n');

export const diffLines = (previous: string, next: string): LineDiffOp[] => {
  const previousLines = splitLines(previous);
  const nextLines = splitLines(next);
  const previousCount = previousLines.length;
  const nextCount = nextLines.length;

  const lcsLength: number[][] = Array.from({ length: previousCount + 1 }, () =>
    new Array<number>(nextCount + 1).fill(0),
  );

  for (let i = previousCount - 1; i >= 0; i -= 1) {
    for (let j = nextCount - 1; j >= 0; j -= 1) {
      lcsLength[i][j] =
        previousLines[i] === nextLines[j]
          ? lcsLength[i + 1][j + 1] + 1
          : Math.max(lcsLength[i + 1][j], lcsLength[i][j + 1]);
    }
  }

  const ops: LineDiffOp[] = [];
  let i = 0;
  let j = 0;

  while (i < previousCount && j < nextCount) {
    if (previousLines[i] === nextLines[j]) {
      ops.push({ kind: 'equal', text: previousLines[i] });
      i += 1;
      j += 1;
    } else if (lcsLength[i + 1][j] >= lcsLength[i][j + 1]) {
      ops.push({ kind: 'remove', text: previousLines[i] });
      i += 1;
    } else {
      ops.push({ kind: 'add', text: nextLines[j] });
      j += 1;
    }
  }

  while (i < previousCount) {
    ops.push({ kind: 'remove', text: previousLines[i] });
    i += 1;
  }

  while (j < nextCount) {
    ops.push({ kind: 'add', text: nextLines[j] });
    j += 1;
  }

  return ops;
};

export const groupLineHunks = (ops: LineDiffOp[]): LineHunk[] => {
  const hunks: LineHunk[] = [];
  let originalLine = 1;
  let modifiedLine = 1;
  let index = 0;

  while (index < ops.length) {
    if (ops[index].kind === 'equal') {
      originalLine += 1;
      modifiedLine += 1;
      index += 1;
      continue;
    }

    const startOpIndex = index;
    const originalStartLine = originalLine;
    const modifiedStartLine = modifiedLine;
    const removedLines: string[] = [];
    const addedLines: string[] = [];

    while (index < ops.length && ops[index].kind !== 'equal') {
      if (ops[index].kind === 'remove') {
        removedLines.push(ops[index].text);
        originalLine += 1;
      } else {
        addedLines.push(ops[index].text);
        modifiedLine += 1;
      }
      index += 1;
    }

    hunks.push({
      addedLines,
      endOpIndex: index,
      modifiedStartLine,
      originalStartLine,
      removedLines,
      startOpIndex,
    });
  }

  return hunks;
};

export const revertLineHunk = (
  ops: LineDiffOp[],
  hunk: Pick<LineHunk, 'endOpIndex' | 'startOpIndex'>,
): string =>
  ops
    .flatMap((op, index) => {
      if (op.kind === 'equal') return [op.text];

      const isTargetHunk =
        index >= hunk.startOpIndex && index < hunk.endOpIndex;

      if (isTargetHunk) return op.kind === 'remove' ? [op.text] : [];

      return op.kind === 'add' ? [op.text] : [];
    })
    .join('\n');
