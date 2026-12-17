import { describe, expect, test } from 'bun:test';

import { computeLineDelta } from '../lineDelta';

describe('computeLineDelta', () => {
  test('reports no delta for identical text', () => {
    expect(computeLineDelta('a\nb\nc', 'a\nb\nc')).toEqual({
      added: 0,
      removed: 0,
    });
  });

  test('counts a single appended line as added', () => {
    expect(computeLineDelta('a', 'a\nb')).toEqual({ added: 1, removed: 0 });
  });

  test('counts a single deleted line as removed', () => {
    expect(computeLineDelta('a\nb', 'a')).toEqual({ added: 0, removed: 1 });
  });

  test('counts both an addition and a removal when one line is replaced', () => {
    expect(computeLineDelta('a\nb', 'a\nc')).toEqual({ added: 1, removed: 1 });
  });

  test('collapses duplicate line removal via multiset counting', () => {
    expect(computeLineDelta('a\na\na', 'a')).toEqual({ added: 0, removed: 2 });
  });

  test('reports zero delta when lines are merely reordered', () => {
    expect(computeLineDelta('a\nb\nc', 'c\na\nb')).toEqual({
      added: 0,
      removed: 0,
    });
  });

  test('treats an empty string as zero lines when content is added', () => {
    expect(computeLineDelta('', 'a')).toEqual({ added: 1, removed: 0 });
  });

  test('treats an empty string as zero lines when content is removed', () => {
    expect(computeLineDelta('a', '')).toEqual({ added: 0, removed: 1 });
  });

  test('treats two empty strings as identical (no delta)', () => {
    expect(computeLineDelta('', '')).toEqual({ added: 0, removed: 0 });
  });
});
