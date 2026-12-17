import { describe, expect, test } from 'bun:test';

import { positionToLineColumn } from '../positionToLineColumn';

describe('positionToLineColumn: single-line source', () => {
  test('position 0 is line 1, column 1', () => {
    expect(positionToLineColumn('hello world', 0)).toEqual({
      column: 1,
      line: 1,
    });
  });

  test('a mid-string position lands on the same line at the matching column', () => {
    expect(positionToLineColumn('hello world', 5)).toEqual({
      column: 6,
      line: 1,
    });
  });

  test('a position at the end of the string lands one past the last character', () => {
    expect(positionToLineColumn('hello', 5)).toEqual({
      column: 6,
      line: 1,
    });
  });
});

describe('positionToLineColumn: multi-line source', () => {
  const source = 'foo\nbar\nbaz';

  test('a position right after a newline starts the next line at column 1', () => {
    expect(positionToLineColumn(source, 4)).toEqual({ column: 1, line: 2 });
  });

  test('a position mid-way through a later line reports the correct line and column', () => {
    expect(positionToLineColumn(source, 9)).toEqual({ column: 2, line: 3 });
  });

  test('a position on the final line at end of source', () => {
    expect(positionToLineColumn(source, source.length)).toEqual({
      column: 4,
      line: 3,
    });
  });

  test('a position exactly at a newline character counts it as ending the prior line', () => {
    expect(positionToLineColumn(source, 3)).toEqual({ column: 4, line: 1 });
  });
});

describe('positionToLineColumn: edge cases', () => {
  test('an empty source at position 0 is line 1, column 1', () => {
    expect(positionToLineColumn('', 0)).toEqual({ column: 1, line: 1 });
  });

  test('consecutive newlines produce an empty line with column 1', () => {
    expect(positionToLineColumn('a\n\nb', 2)).toEqual({ column: 1, line: 2 });
  });

  test('a lone carriage return is not treated as a line break', () => {
    expect(positionToLineColumn('foo\rbar', 7)).toEqual({
      column: 8,
      line: 1,
    });
  });

  test('a position beyond the source length clamps to the end', () => {
    expect(positionToLineColumn('abc', 100)).toEqual({ column: 4, line: 1 });
  });
});
