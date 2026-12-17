import { describe, expect, test } from 'bun:test';

import { resolveOptionNameCommit } from '../interactionOptionRowLogic';

describe('resolveOptionNameCommit', () => {
  test('returns the trimmed candidate when it differs from the current name and is valid', () => {
    expect(resolveOptionNameCommit('  newName  ', 'oldName', () => true)).toBe(
      'newName',
    );
  });

  test('returns null when the trimmed candidate matches the current name', () => {
    expect(
      resolveOptionNameCommit('  sameName  ', 'sameName', () => true),
    ).toBe(null);
  });

  test('returns null when the trimmed candidate is invalid', () => {
    expect(resolveOptionNameCommit('takenName', 'oldName', () => false)).toBe(
      null,
    );
  });
});
