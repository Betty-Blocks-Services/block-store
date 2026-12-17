import { describe, expect, test } from 'bun:test';

import { diffLines, groupLineHunks, revertLineHunk } from '../lineDiff';

describe('diffLines', () => {
  test('identical text produces only equal ops', () => {
    const ops = diffLines('a\nb\nc', 'a\nb\nc');

    expect(ops).toEqual([
      { kind: 'equal', text: 'a' },
      { kind: 'equal', text: 'b' },
      { kind: 'equal', text: 'c' },
    ]);
  });

  test('a pure insertion in the middle reports add ops around the equal lines', () => {
    const ops = diffLines('a\nc', 'a\nb\nc');

    expect(ops).toEqual([
      { kind: 'equal', text: 'a' },
      { kind: 'add', text: 'b' },
      { kind: 'equal', text: 'c' },
    ]);
  });

  test('a pure removal in the middle reports a remove op around the equal lines', () => {
    const ops = diffLines('a\nb\nc', 'a\nc');

    expect(ops).toEqual([
      { kind: 'equal', text: 'a' },
      { kind: 'remove', text: 'b' },
      { kind: 'equal', text: 'c' },
    ]);
  });

  test('extra trailing lines in the previous text are flushed as trailing removes', () => {
    const ops = diffLines('a\nb\nc', 'a');

    expect(ops).toEqual([
      { kind: 'equal', text: 'a' },
      { kind: 'remove', text: 'b' },
      { kind: 'remove', text: 'c' },
    ]);
  });

  test('extra trailing lines in the next text are flushed as trailing adds', () => {
    const ops = diffLines('a', 'a\nb\nc');

    expect(ops).toEqual([
      { kind: 'equal', text: 'a' },
      { kind: 'add', text: 'b' },
      { kind: 'add', text: 'c' },
    ]);
  });

  test('an empty previous text reports every next line as added', () => {
    const ops = diffLines('', 'a\nb');

    expect(ops).toEqual([
      { kind: 'remove', text: '' },
      { kind: 'add', text: 'a' },
      { kind: 'add', text: 'b' },
    ]);
  });
});

describe('groupLineHunks', () => {
  test('no ops produce no hunks', () => {
    expect(groupLineHunks([])).toEqual([]);
  });

  test('a single-line replacement groups into one hunk with correct line numbers', () => {
    const ops = diffLines('a\nb\nc', 'a\nB\nc');
    const hunks = groupLineHunks(ops);

    expect(hunks).toEqual([
      {
        addedLines: ['B'],
        endOpIndex: 3,
        modifiedStartLine: 2,
        originalStartLine: 2,
        removedLines: ['b'],
        startOpIndex: 1,
      },
    ]);
  });

  test('two separated changes group into two independent hunks', () => {
    const ops = diffLines('a\nb\nc\nd\ne', 'A\nb\nc\nD\ne');
    const hunks = groupLineHunks(ops);

    expect(hunks.length).toBe(2);
    expect(hunks[0].originalStartLine).toBe(1);
    expect(hunks[0].modifiedStartLine).toBe(1);
    expect(hunks[1].originalStartLine).toBe(4);
    expect(hunks[1].modifiedStartLine).toBe(4);
  });
});

describe('revertLineHunk', () => {
  test('reverting the only hunk restores the previous text byte-for-byte', () => {
    const previous = 'a\nb\nc';
    const next = 'a\nB\nc';
    const ops = diffLines(previous, next);
    const [hunk] = groupLineHunks(ops);

    expect(revertLineHunk(ops, hunk)).toBe(previous);
  });

  test('reverting one of several hunks leaves the others intact', () => {
    const previous = 'a\nb\nc\nd\ne';
    const next = 'A\nb\nc\nD\ne';
    const ops = diffLines(previous, next);
    const [firstHunk, secondHunk] = groupLineHunks(ops);

    expect(revertLineHunk(ops, firstHunk)).toBe('a\nb\nc\nD\ne');
    expect(revertLineHunk(ops, secondHunk)).toBe('A\nb\nc\nd\ne');
  });
});
