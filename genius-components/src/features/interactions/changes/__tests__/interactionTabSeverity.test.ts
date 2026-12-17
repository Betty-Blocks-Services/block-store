import { describe, expect, test } from 'bun:test';

import { computeInteractionTabSeverity } from '../interactionTabSeverity';
import type { InteractionChangeGroup, InteractionChangeTree } from '../types';

const buildGroup = (
  overrides: Partial<InteractionChangeGroup>,
): InteractionChangeGroup => ({
  count: 0,
  groupId: 'details',
  items: [],
  label: 'Details',
  ...overrides,
});

describe('computeInteractionTabSeverity', () => {
  test('returns no severities for an empty tree', () => {
    const tree: InteractionChangeTree = { count: 0, groups: [] };

    expect(computeInteractionTabSeverity(tree)).toEqual({});
  });

  test('marks only the tabs whose group has changes', () => {
    const tree: InteractionChangeTree = {
      count: 2,
      groups: [
        buildGroup({ count: 1, groupId: 'details' }),
        buildGroup({ count: 0, groupId: 'function', label: 'Function' }),
        buildGroup({ count: 0, groupId: 'options', label: 'Options' }),
        buildGroup({ count: 1, groupId: 'arguments', label: 'Arguments' }),
      ],
    };

    expect(computeInteractionTabSeverity(tree)).toEqual({
      arguments: 'changed',
      details: 'changed',
    });
  });
});
