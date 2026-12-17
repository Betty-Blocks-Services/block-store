import { describe, expect, test } from 'bun:test';

import { buildSaveLabel } from '../saveLabel';

describe('buildSaveLabel ai-proposal mode', () => {
  test('pluralizes "change" for a count greater than one', () => {
    expect(
      buildSaveLabel({
        count: 3,
        errorCount: 0,
        mode: 'ai-proposal',
        warningCount: 0,
      }),
    ).toBe('Apply 3 changes');
  });

  test('keeps "change" singular for a count of one', () => {
    expect(
      buildSaveLabel({
        count: 1,
        errorCount: 0,
        mode: 'ai-proposal',
        warningCount: 0,
      }),
    ).toBe('Apply 1 change');
  });

  test('ignores error/warning counts entirely', () => {
    expect(
      buildSaveLabel({
        count: 2,
        errorCount: 5,
        mode: 'ai-proposal',
        warningCount: 5,
      }),
    ).toBe('Apply 2 changes');
  });
});

describe('buildSaveLabel manual mode', () => {
  test('errors take priority over warnings and count', () => {
    expect(
      buildSaveLabel({
        count: 4,
        errorCount: 2,
        mode: 'manual',
        warningCount: 3,
      }),
    ).toBe('2 errors · Save anyway');
  });

  test('keeps "error" singular for an error count of one', () => {
    expect(
      buildSaveLabel({
        count: 1,
        errorCount: 1,
        mode: 'manual',
        warningCount: 0,
      }),
    ).toBe('1 error · Save anyway');
  });

  test('warnings take priority over count when there are no errors', () => {
    expect(
      buildSaveLabel({
        count: 4,
        errorCount: 0,
        mode: 'manual',
        warningCount: 2,
      }),
    ).toBe('2 warnings · Save changes');
  });

  test('keeps "warning" singular for a warning count of one', () => {
    expect(
      buildSaveLabel({
        count: 1,
        errorCount: 0,
        mode: 'manual',
        warningCount: 1,
      }),
    ).toBe('1 warning · Save changes');
  });

  test('falls back to the plain count when there are no errors or warnings', () => {
    expect(
      buildSaveLabel({
        count: 5,
        errorCount: 0,
        mode: 'manual',
        warningCount: 0,
      }),
    ).toBe('5 · Save changes');
  });
});
