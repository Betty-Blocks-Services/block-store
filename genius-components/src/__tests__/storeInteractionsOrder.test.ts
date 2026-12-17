import { describe, expect, test } from 'bun:test';

import { collapseFunction } from '../collapseFunction';
import { omitInteractionIndex } from '../shared/interactionOrder';
import { all } from '../store-interactions';

const MASTER_ORDER = [
  'runAction',
  'resetVariable',
  'redirect',
  'refetchPageVariable',
  'updateVariables',
  'loadNextPage',
  'loadPreviousPage',
  'login',
  'logout',
  'setLanguage',
  'toggleItemInCollection',
];

const MASTER_KEYS = [
  'version',
  'type',
  'name',
  'label',
  'description',
  'options',
  'function',
  'arguments',
];

describe('all()', () => {
  test('returns interactions in the canonical master order', async () => {
    const interactions = await all();

    expect(interactions.map((interaction) => interaction.name)).toEqual(
      MASTER_ORDER,
    );
  });

  test('the public-shaped projection has no index key and preserves master key order', async () => {
    const interactions = await all();
    const collapsed = interactions.map((interaction) => ({
      ...omitInteractionIndex(interaction),
      function: collapseFunction(interaction.function),
    }));

    collapsed.forEach((entry) => {
      expect(entry).not.toHaveProperty('index');

      const relevantKeys = Object.keys(entry).filter((key) =>
        MASTER_KEYS.includes(key),
      );

      expect(relevantKeys).toEqual(MASTER_KEYS);
    });
  });
});
