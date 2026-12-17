import { describe, expect, test } from 'bun:test';

import { all } from '../store-interactions';

const options = async () => {
  const interactions = await all();
  const interaction = interactions.find(
    ({ name }) => name === 'toggleItemInCollection',
  );

  return {
    collection: interaction?.options.find(({ name }) => name === 'collection'),
    item: interaction?.options.find(({ name }) => name === 'item'),
  };
};

describe('toggleItemInCollection options', () => {
  test('the item option points at the collection option', async () => {
    const { item } = await options();

    expect(item?.meta.source).toBe('collection');
  });

  test('the item option declares no static allowed kinds', async () => {
    const { item } = await options();

    expect(item?.configuration?.allowedKinds).toBeUndefined();
  });

  test('the collection option still restricts to the custom collection kinds', async () => {
    const { collection } = await options();

    expect(collection?.configuration?.allowedKinds).toEqual([
      'INTEGER_ARRAY',
      'STRING_ARRAY',
    ]);
  });
});
