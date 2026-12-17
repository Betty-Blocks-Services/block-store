import { describe, expect, test } from 'bun:test';

import type { Interaction } from '@/shared';
import {
  groupByType,
  groupInteractions,
  matchesInteractionSearch,
  sortInteractionsForLibrary,
} from '../interactionLibraryView';

const buildInteraction = (
  overrides: Partial<Interaction> = {},
): Interaction => ({
  arguments: [],
  description: 'Runs an action',
  function: '() => {}',
  label: 'Run Action',
  name: 'runAction',
  options: [],
  type: 'NATIVE',
  version: '1.0',
  ...overrides,
});

describe('groupByType', () => {
  test('groups interactions by their type', () => {
    const runAction = buildInteraction({ name: 'runAction', type: 'NATIVE' });
    const custom = buildInteraction({ name: 'custom', type: 'CUSTOM' });

    expect(groupByType([runAction, custom])).toEqual({
      CUSTOM: [custom],
      NATIVE: [runAction],
    });
  });

  test('falls back to "Other" for an empty type', () => {
    const interaction = buildInteraction({ name: 'mystery', type: '' });

    expect(groupByType([interaction])).toEqual({ Other: [interaction] });
  });

  test('preserves insertion order within a group', () => {
    const zebra = buildInteraction({ name: 'zebra', type: 'NATIVE' });
    const alpha = buildInteraction({ name: 'alpha', type: 'NATIVE' });

    expect(groupByType([zebra, alpha])).toEqual({ NATIVE: [zebra, alpha] });
  });
});

describe('matchesInteractionSearch', () => {
  test('matches any non-empty query when trimmed to empty', () => {
    expect(matchesInteractionSearch(buildInteraction(), '   ')).toBe(true);
  });

  test('matches on name', () => {
    expect(
      matchesInteractionSearch(buildInteraction({ name: 'runAction' }), 'run'),
    ).toBe(true);
  });

  test('matches on label', () => {
    const interaction = buildInteraction({ label: 'Redirect user' });
    expect(matchesInteractionSearch(interaction, 'redirect')).toBe(true);
  });

  test('matches on description', () => {
    const interaction = buildInteraction({ description: 'Navigates away' });
    expect(matchesInteractionSearch(interaction, 'navigates')).toBe(true);
  });

  test('is case-insensitive', () => {
    expect(
      matchesInteractionSearch(buildInteraction({ name: 'runAction' }), 'RUN'),
    ).toBe(true);
  });

  test('returns false when nothing matches', () => {
    expect(
      matchesInteractionSearch(
        buildInteraction({ name: 'runAction' }),
        'redirect',
      ),
    ).toBe(false);
  });

  test('skips a missing description without throwing', () => {
    const interaction = buildInteraction({
      description: '',
      name: 'runAction',
    });

    expect(matchesInteractionSearch(interaction, 'run')).toBe(true);
  });
});

describe('sortInteractionsForLibrary', () => {
  test('sorts indexed interactions ascending by index, ahead of unindexed ones', () => {
    const second = buildInteraction({
      index: 1,
      label: 'Second',
      name: 'second',
    });
    const first = buildInteraction({
      index: 0,
      label: 'First',
      name: 'first',
    });
    const unindexed = buildInteraction({ label: 'Zzz', name: 'zzz' });

    expect(sortInteractionsForLibrary([unindexed, second, first])).toEqual([
      first,
      second,
      unindexed,
    ]);
  });

  test('ties on index fall back to label, not name', () => {
    const zebra = buildInteraction({
      index: 0,
      label: 'Alpha label',
      name: 'zebraAction',
    });
    const alpha = buildInteraction({
      index: 0,
      label: 'Zeta label',
      name: 'alphaAction',
    });

    expect(sortInteractionsForLibrary([alpha, zebra])).toEqual([zebra, alpha]);
  });

  test('sorts unindexed interactions by label, falling back to name when label is empty', () => {
    const zebra = buildInteraction({ label: 'Zebra', name: 'zebraAction' });
    const alpha = buildInteraction({ label: 'Alpha', name: 'alphaAction' });

    expect(sortInteractionsForLibrary([zebra, alpha])).toEqual([alpha, zebra]);
  });

  test('falls back to name when label is empty', () => {
    const zebra = buildInteraction({ label: '', name: 'zebraAction' });
    const alpha = buildInteraction({ label: '', name: 'alphaAction' });

    expect(sortInteractionsForLibrary([zebra, alpha])).toEqual([alpha, zebra]);
  });

  test('does not mutate the input array', () => {
    const zebra = buildInteraction({ label: 'Zebra', name: 'zebraAction' });
    const alpha = buildInteraction({ label: 'Alpha', name: 'alphaAction' });
    const original = [zebra, alpha];

    sortInteractionsForLibrary(original);

    expect(original).toEqual([zebra, alpha]);
  });
});

describe('groupInteractions', () => {
  test('filters by search query, groups by type, and sorts groups', () => {
    const runAction = buildInteraction({
      name: 'runAction',
      type: 'NATIVE',
    });
    const custom = buildInteraction({ name: 'custom', type: 'CUSTOM' });

    const result = groupInteractions([runAction, custom], { searchQuery: '' });

    expect(result).toEqual([
      ['CUSTOM', [custom]],
      ['NATIVE', [runAction]],
    ]);
  });

  test('an empty search query includes every interaction', () => {
    const interaction = buildInteraction({ name: 'runAction' });

    expect(groupInteractions([interaction], { searchQuery: '' })).toEqual([
      ['NATIVE', [interaction]],
    ]);
  });

  test('a set search query excludes non-matching interactions', () => {
    const runAction = buildInteraction({ name: 'runAction' });
    const redirect = buildInteraction({ name: 'redirect' });

    expect(
      groupInteractions([runAction, redirect], { searchQuery: 'redirect' }),
    ).toEqual([['NATIVE', [redirect]]]);
  });
});
