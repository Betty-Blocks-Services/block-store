import { describe, expect, test } from 'bun:test';

import type { Interaction } from '../interaction';
import {
  compareInteractionIndex,
  compareInteractionOrder,
  omitInteractionIndex,
  sortInteractionsByOrder,
} from '../interactionOrder';

const buildInteraction = (
  overrides: Partial<Interaction> = {},
): Interaction => ({
  arguments: [],
  description: 'Description',
  function: '() => {}',
  label: 'Label',
  name: 'zzz',
  options: [],
  type: 'NATIVE',
  version: '1.0',
  ...overrides,
});

describe('compareInteractionIndex', () => {
  test('sorts ascending by index when both have an index', () => {
    const a = buildInteraction({ index: 2, name: 'a' });
    const b = buildInteraction({ index: 1, name: 'b' });

    expect(compareInteractionIndex(a, b)).toBeGreaterThan(0);
    expect(compareInteractionIndex(b, a)).toBeLessThan(0);
  });

  test('sorts the indexed one first when only a has an index', () => {
    const a = buildInteraction({ index: 0, name: 'a' });
    const b = buildInteraction({ name: 'b' });

    expect(compareInteractionIndex(a, b)).toBeLessThan(0);
  });

  test('sorts the indexed one first when only b has an index', () => {
    const a = buildInteraction({ name: 'a' });
    const b = buildInteraction({ index: 0, name: 'b' });

    expect(compareInteractionIndex(a, b)).toBeGreaterThan(0);
  });

  test('returns 0 when neither has an index', () => {
    const a = buildInteraction({ name: 'a' });
    const b = buildInteraction({ name: 'b' });

    expect(compareInteractionIndex(a, b)).toBe(0);
  });

  test('returns 0 when indices are tied', () => {
    const a = buildInteraction({ index: 3, name: 'a' });
    const b = buildInteraction({ index: 3, name: 'b' });

    expect(compareInteractionIndex(a, b)).toBe(0);
  });
});

describe('compareInteractionOrder', () => {
  test('sorts ascending by index when both have an index', () => {
    const a = buildInteraction({ index: 2, name: 'a' });
    const b = buildInteraction({ index: 1, name: 'b' });

    expect(compareInteractionOrder(a, b)).toBeGreaterThan(0);
    expect(compareInteractionOrder(b, a)).toBeLessThan(0);
  });

  test('sorts the indexed one first when only a has an index', () => {
    const a = buildInteraction({ index: 0, name: 'a' });
    const b = buildInteraction({ name: 'b' });

    expect(compareInteractionOrder(a, b)).toBeLessThan(0);
  });

  test('sorts the indexed one first when only b has an index', () => {
    const a = buildInteraction({ name: 'a' });
    const b = buildInteraction({ index: 0, name: 'b' });

    expect(compareInteractionOrder(a, b)).toBeGreaterThan(0);
  });

  test('falls back to name comparison when neither has an index', () => {
    const a = buildInteraction({ name: 'b' });
    const b = buildInteraction({ name: 'a' });

    expect(compareInteractionOrder(a, b)).toBeGreaterThan(0);
    expect(compareInteractionOrder(b, a)).toBeLessThan(0);
  });

  test('falls back to name comparison when indices are tied', () => {
    const a = buildInteraction({ index: 3, name: 'b' });
    const b = buildInteraction({ index: 3, name: 'a' });

    expect(compareInteractionOrder(a, b)).toBeGreaterThan(0);
    expect(compareInteractionOrder(b, a)).toBeLessThan(0);
  });
});

describe('sortInteractionsByOrder', () => {
  test('orders indexed interactions ascending and puts unindexed ones last, alphabetically', () => {
    const runAction = buildInteraction({ index: 0, name: 'runAction' });
    const resetVariable = buildInteraction({ index: 1, name: 'resetVariable' });
    const zeta = buildInteraction({ name: 'zeta' });
    const alpha = buildInteraction({ name: 'alpha' });

    const result = sortInteractionsByOrder([
      zeta,
      resetVariable,
      alpha,
      runAction,
    ]);

    expect(result.map((interaction) => interaction.name)).toEqual([
      'runAction',
      'resetVariable',
      'alpha',
      'zeta',
    ]);
  });

  test('does not mutate its input array', () => {
    const list = [
      buildInteraction({ index: 1, name: 'b' }),
      buildInteraction({ index: 0, name: 'a' }),
    ];
    const original = [...list];

    sortInteractionsByOrder(list);

    expect(list).toEqual(original);
  });
});

describe('omitInteractionIndex', () => {
  test('removes the index key while preserving the order of the remaining keys', () => {
    const interaction = buildInteraction({ index: 4 });

    const result = omitInteractionIndex(interaction);

    expect(Object.keys(result)).toEqual([
      'arguments',
      'description',
      'function',
      'label',
      'name',
      'options',
      'type',
      'version',
    ]);
    expect(result).not.toHaveProperty('index');
  });

  test('is a no-op key-wise when no index was set', () => {
    const interaction = buildInteraction();

    const result = omitInteractionIndex(interaction);

    expect(result).toEqual(interaction);
  });
});
