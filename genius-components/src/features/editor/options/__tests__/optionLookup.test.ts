import { describe, expect, test } from 'bun:test';

import type { NormalizedOptions } from '@/lib/options/normalizedOptions';
import {
  clampPosition,
  findContainerOfOption,
  isNameTaken,
} from '../optionLookup';

const buildLayout = (): NormalizedOptions => ({
  containers: [
    {
      id: 'cat-0',
      isUngrouped: false,
      label: 'Behavior',
      memberIds: ['opt-0'],
    },
    {
      id: 'ungrouped',
      isUngrouped: true,
      label: 'Ungrouped',
      memberIds: ['opt-1'],
    },
  ],
  optionsById: new Map([
    ['opt-0', { name: 'disabled', type: 'boolean' }],
    ['opt-1', { name: 'label', type: 'string' }],
  ]),
  paramOrder: ['opt-0', 'opt-1'],
});

describe('findContainerOfOption', () => {
  test('returns the container holding the given option id', () => {
    const layout = buildLayout();

    expect(findContainerOfOption(layout, 'opt-1')?.id).toBe('ungrouped');
  });

  test('returns undefined when no container has the option id', () => {
    const layout = buildLayout();

    expect(findContainerOfOption(layout, 'missing')).toBeUndefined();
  });
});

describe('isNameTaken', () => {
  test('returns false for an empty candidate name', () => {
    const layout = buildLayout();

    expect(isNameTaken(layout, '')).toBe(false);
  });

  test('returns true when another option already has that name', () => {
    const layout = buildLayout();

    expect(isNameTaken(layout, 'disabled')).toBe(true);
  });

  test('returns false when the only match is the excluded id', () => {
    const layout = buildLayout();

    expect(isNameTaken(layout, 'disabled', 'opt-0')).toBe(false);
  });

  test('returns false when no option has that name', () => {
    const layout = buildLayout();

    expect(isNameTaken(layout, 'unused')).toBe(false);
  });
});

describe('clampPosition', () => {
  test('clamps below the range up to 1', () => {
    expect(clampPosition(0, 5)).toBe(1);
    expect(clampPosition(-3, 5)).toBe(1);
  });

  test('clamps above the range down to memberCount', () => {
    expect(clampPosition(9, 5)).toBe(5);
  });

  test('leaves an in-range value untouched', () => {
    expect(clampPosition(3, 5)).toBe(3);
  });

  test('falls back to 1 as the ceiling when memberCount is 0', () => {
    expect(clampPosition(5, 0)).toBe(1);
  });
});
