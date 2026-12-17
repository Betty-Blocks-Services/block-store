import { describe, expect, test } from 'bun:test';

import type { Interaction } from '@/shared';
import { normalizeReadonlyInteractions } from '../normalize';

const buildInteraction = (
  overrides: Partial<Interaction> = {},
): Interaction => ({
  arguments: [],
  description: 'Description',
  function: '() => {}',
  label: 'Label',
  name: 'runAction',
  options: [],
  type: 'NATIVE',
  version: '1.0',
  ...overrides,
});

describe('normalizeReadonlyInteractions', () => {
  test('derives index from array position when absent', () => {
    const interactions = [
      buildInteraction({ name: 'first' }),
      buildInteraction({ name: 'second' }),
      buildInteraction({ name: 'third' }),
    ];

    const result = normalizeReadonlyInteractions(interactions);

    expect(result.map((interaction) => interaction.index)).toEqual([0, 1, 2]);
  });

  test('leaves an already-present index untouched', () => {
    const interactions = [buildInteraction({ index: 7, name: 'first' })];

    const result = normalizeReadonlyInteractions(interactions);

    expect(result[0].index).toBe(7);
  });

  test('preserves already-present index even when it differs from array position', () => {
    const interactions = [
      buildInteraction({ index: 5, name: 'first' }),
      buildInteraction({ name: 'second' }),
    ];

    const result = normalizeReadonlyInteractions(interactions);

    expect(result.map((interaction) => interaction.index)).toEqual([5, 1]);
  });

  test('is safe on an empty array', () => {
    expect(normalizeReadonlyInteractions([])).toEqual([]);
  });

  test('does not mutate its input', () => {
    const interactions = [buildInteraction({ name: 'first' })];

    normalizeReadonlyInteractions(interactions);

    expect(interactions[0].index).toBeUndefined();
  });
});
