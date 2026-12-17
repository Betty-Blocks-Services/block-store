import { describe, expect, test } from 'bun:test';

import { shouldAdoptExternalValue } from '../debouncedFieldLogic';

describe('shouldAdoptExternalValue', () => {
  test('adopts when nothing is pending and the external value differs from local', () => {
    expect(
      shouldAdoptExternalValue({
        externalValue: 'string',
        hasPendingWrite: false,
        localValue: '',
      }),
    ).toBe(true);
  });

  test('does not adopt when nothing is pending and the external value matches local', () => {
    expect(
      shouldAdoptExternalValue({
        externalValue: 'Button',
        hasPendingWrite: false,
        localValue: 'Button',
      }),
    ).toBe(false);
  });

  test('does not adopt while a write is pending, even if the external value differs from local', () => {
    expect(
      shouldAdoptExternalValue({
        externalValue: 'Reverted',
        hasPendingWrite: true,
        localValue: 'Typing',
      }),
    ).toBe(false);
  });

  test('does not adopt while a write is pending and the external value matches local', () => {
    expect(
      shouldAdoptExternalValue({
        externalValue: 'Button',
        hasPendingWrite: true,
        localValue: 'Button',
      }),
    ).toBe(false);
  });
});
