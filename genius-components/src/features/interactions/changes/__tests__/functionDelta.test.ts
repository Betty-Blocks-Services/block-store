import { describe, expect, test } from 'bun:test';

import { computeInteractionFunctionDelta } from '../functionDelta';

describe('computeInteractionFunctionDelta', () => {
  test('returns zero added and removed for identical strings', () => {
    expect(computeInteractionFunctionDelta('() => {}', '() => {}')).toEqual({
      added: 0,
      removed: 0,
    });
  });

  test('returns zero added and removed for two empty strings', () => {
    expect(computeInteractionFunctionDelta('', '')).toEqual({
      added: 0,
      removed: 0,
    });
  });

  test('counts only additions when growing from an empty string', () => {
    expect(computeInteractionFunctionDelta('', 'a\nb')).toEqual({
      added: 2,
      removed: 0,
    });
  });

  test('counts only removals when shrinking to an empty string', () => {
    expect(computeInteractionFunctionDelta('a\nb', '')).toEqual({
      added: 0,
      removed: 2,
    });
  });

  test('counts both additions and removals for a mixed change', () => {
    expect(
      computeInteractionFunctionDelta(
        '() => {}',
        '(url) => {\n  history.push(url);\n}',
      ),
    ).toEqual({ added: 3, removed: 1 });
  });

  test('counts repeated identical lines using per-line multiset accounting', () => {
    expect(computeInteractionFunctionDelta('a\na\na', 'a\na')).toEqual({
      added: 0,
      removed: 1,
    });
  });
});
