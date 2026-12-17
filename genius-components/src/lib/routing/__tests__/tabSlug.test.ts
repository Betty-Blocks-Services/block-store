import { describe, expect, test } from 'bun:test';

import { parseTabSlug, tabSelectionToSlug } from '../tabSlug';

describe('tabSelectionToSlug', () => {
  test('maps each code sub-tab to its own code- slug', () => {
    expect(tabSelectionToSlug({ codeSubTab: 'jss', tab: 'code' })).toBe(
      'code-jss',
    );
    expect(tabSelectionToSlug({ codeSubTab: 'jsx', tab: 'code' })).toBe(
      'code-jsx',
    );
    expect(tabSelectionToSlug({ codeSubTab: 'packages', tab: 'code' })).toBe(
      'code-packages',
    );
  });

  test('defaults to code-jss when the code tab has no sub-tab given', () => {
    expect(tabSelectionToSlug({ tab: 'code' })).toBe('code-jss');
  });

  test('maps top-level tabs to their slugs, prefab to the plural "prefabs" slug', () => {
    expect(tabSelectionToSlug({ tab: 'options' })).toBe('options');
    expect(tabSelectionToSlug({ tab: 'data' })).toBe('data');
    expect(tabSelectionToSlug({ tab: 'example' })).toBe('example');
    expect(tabSelectionToSlug({ tab: 'prefab' })).toBe('prefabs');
  });

  test('the default tab (metadata) has no slug', () => {
    expect(tabSelectionToSlug({ tab: 'metadata' })).toBeNull();
  });
});

describe('parseTabSlug', () => {
  test('parses code- slugs back to the code tab and sub-tab', () => {
    expect(parseTabSlug('code-jss')).toEqual({
      codeSubTab: 'jss',
      tab: 'code',
    });
    expect(parseTabSlug('code-jsx')).toEqual({
      codeSubTab: 'jsx',
      tab: 'code',
    });
    expect(parseTabSlug('code-packages')).toEqual({
      codeSubTab: 'packages',
      tab: 'code',
    });
  });

  test('parses top-level slugs, "prefabs" back to the internal "prefab" tab', () => {
    expect(parseTabSlug('options')).toEqual({ tab: 'options' });
    expect(parseTabSlug('data')).toEqual({ tab: 'data' });
    expect(parseTabSlug('example')).toEqual({ tab: 'example' });
    expect(parseTabSlug('prefabs')).toEqual({ tab: 'prefab' });
  });

  test('returns null for an unrecognized slug', () => {
    expect(parseTabSlug('not-a-real-tab')).toBeNull();
    expect(parseTabSlug('metadata')).toBeNull();
    expect(parseTabSlug('prefab')).toBeNull();
  });

  test('round-trips every non-default tab selection through both directions', () => {
    const selections: {
      codeSubTab?: 'jss' | 'jsx' | 'packages';
      tab: 'code' | 'options' | 'data' | 'prefab' | 'example';
    }[] = [
      { codeSubTab: 'jss', tab: 'code' },
      { codeSubTab: 'jsx', tab: 'code' },
      { codeSubTab: 'packages', tab: 'code' },
      { tab: 'options' },
      { tab: 'data' },
      { tab: 'prefab' },
      { tab: 'example' },
    ];

    selections.forEach((selection) => {
      const slug = tabSelectionToSlug(selection);

      expect(slug).not.toBeNull();
      expect(parseTabSlug(slug ?? '')).toEqual(selection);
    });
  });
});
