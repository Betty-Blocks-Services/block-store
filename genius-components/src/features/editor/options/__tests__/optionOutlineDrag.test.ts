import { describe, expect, test } from 'bun:test';

import {
  normalize,
  UNGROUPED_CONTAINER_ID,
  type NormalizedOptions,
} from '@/lib/options/normalizedOptions';
import {
  dropOptionAt,
  finalizeCategoryDrag,
  finalizeOptionDrag,
  isSameNormalized,
  reconcileUngrouped,
  resolveEntries,
  resolveOverTarget,
  sameOrder,
} from '../optionOutlineDrag';

const buildLayout = (): NormalizedOptions => {
  const layout = normalize(
    JSON.stringify([
      { name: 'label', type: 'variable' },
      { name: 'icon', type: 'string' },
      { name: 'disabled', type: 'boolean' },
    ]),
    JSON.stringify([
      { label: 'Behavior', members: ['disabled'] },
      { label: 'Advanced', members: [] },
    ]),
  );

  if (!layout) {
    throw new Error('expected a valid layout');
  }

  return layout;
};

const containerByLabel = (
  normalized: NormalizedOptions,
  label: string,
): NormalizedOptions['containers'][number] => {
  const container = normalized.containers.find(
    (entry) => entry.label === label,
  );
  if (!container) throw new Error(`expected a "${label}" container`);
  return container;
};

describe('reconcileUngrouped', () => {
  test('recomputes ungrouped membership from paramOrder minus named members', () => {
    const layout = buildLayout();

    const withMoreNamed: NormalizedOptions = {
      ...layout,
      containers: layout.containers.map((container) =>
        container.label === 'Behavior'
          ? { ...container, memberIds: ['opt-2', 'opt-0'] }
          : container,
      ),
    };

    const reconciled = reconcileUngrouped(withMoreNamed);

    expect(containerByLabel(reconciled, 'Ungrouped').memberIds).toEqual([
      'opt-1',
    ]);
  });

  test('leaves non-ungrouped containers untouched', () => {
    const layout = buildLayout();

    const reconciled = reconcileUngrouped(layout);

    expect(containerByLabel(reconciled, 'Behavior').memberIds).toEqual([
      'opt-2',
    ]);
  });
});

describe('resolveEntries', () => {
  test('maps member ids to their option objects, in order', () => {
    const layout = buildLayout();
    const container = containerByLabel(layout, 'Behavior');

    const entries = resolveEntries(layout, container);

    expect(entries).toEqual([
      { id: 'opt-2', option: { name: 'disabled', type: 'boolean' } },
    ]);
  });

  test('drops member ids that no longer resolve to an option', () => {
    const layout = buildLayout();
    const container = {
      ...containerByLabel(layout, 'Behavior'),
      memberIds: ['opt-2', 'missing'],
    };

    expect(resolveEntries(layout, container)).toEqual([
      { id: 'opt-2', option: { name: 'disabled', type: 'boolean' } },
    ]);
  });
});

describe('resolveOverTarget', () => {
  test('resolves an option sortable id to its container and index', () => {
    const layout = buildLayout();

    expect(resolveOverTarget(layout, 'opt:opt-2')).toEqual({
      containerId: containerByLabel(layout, 'Behavior').id,
      index: 0,
    });
  });

  test('returns null for an option sortable id whose option has no container', () => {
    const layout = buildLayout();
    const detached: NormalizedOptions = {
      ...layout,
      containers: layout.containers.map((container) => ({
        ...container,
        memberIds: container.memberIds.filter((id) => id !== 'opt-2'),
      })),
    };

    expect(resolveOverTarget(detached, 'opt:opt-2')).toBeNull();
  });

  test('resolves a container id to an end-of-list index', () => {
    const layout = buildLayout();
    const advanced = containerByLabel(layout, 'Advanced');

    expect(resolveOverTarget(layout, advanced.id)).toEqual({
      containerId: advanced.id,
      index: 0,
    });
  });

  test('returns null for an unrecognized over id', () => {
    const layout = buildLayout();

    expect(resolveOverTarget(layout, 'does-not-exist')).toBeNull();
  });
});

describe('dropOptionAt', () => {
  test('reorders within the same container (ungrouped reorder rewrites paramOrder)', () => {
    const layout = buildLayout();

    const result = dropOptionAt(layout, 'opt-0', {
      containerId: UNGROUPED_CONTAINER_ID,
      index: 1,
    });

    expect(result.paramOrder).toEqual(['opt-1', 'opt-0', 'opt-2']);
  });

  test('moves into the Ungrouped container: clears the source category, paramOrder reflects the new position', () => {
    const layout = buildLayout();

    const result = dropOptionAt(layout, 'opt-2', {
      containerId: UNGROUPED_CONTAINER_ID,
      index: 0,
    });

    expect(containerByLabel(result, 'Behavior').memberIds).toEqual([]);
    expect(result.paramOrder).toEqual(['opt-2', 'opt-0', 'opt-1']);
  });

  test('moves into a different named container', () => {
    const layout = buildLayout();
    const advanced = containerByLabel(layout, 'Advanced');

    const result = dropOptionAt(layout, 'opt-2', {
      containerId: advanced.id,
      index: 0,
    });

    expect(containerByLabel(result, 'Behavior').memberIds).toEqual([]);
    expect(containerByLabel(result, 'Advanced').memberIds).toEqual(['opt-2']);
  });
});

describe('sameOrder', () => {
  test('true for identical sequences', () => {
    expect(sameOrder(['a', 'b'], ['a', 'b'])).toBe(true);
  });

  test('false when lengths differ', () => {
    expect(sameOrder(['a'], ['a', 'b'])).toBe(false);
  });

  test('false when entries differ at the same position', () => {
    expect(sameOrder(['a', 'b'], ['a', 'c'])).toBe(false);
  });
});

describe('isSameNormalized', () => {
  test('true when paramOrder and every container order match', () => {
    const layout = buildLayout();

    expect(isSameNormalized(layout, buildLayout())).toBe(true);
  });

  test('false when paramOrder differs', () => {
    const layout = buildLayout();
    const changed: NormalizedOptions = {
      ...layout,
      paramOrder: ['opt-2', 'opt-1', 'opt-0'],
    };

    expect(isSameNormalized(layout, changed)).toBe(false);
  });

  test('false when the container count differs', () => {
    const layout = buildLayout();
    const changed: NormalizedOptions = {
      ...layout,
      containers: layout.containers.slice(0, 1),
    };

    expect(isSameNormalized(layout, changed)).toBe(false);
  });

  test('false when a container member order differs', () => {
    const layout = buildLayout();
    const changed: NormalizedOptions = {
      ...layout,
      containers: layout.containers.map((container) =>
        container.label === 'Ungrouped'
          ? { ...container, memberIds: [...container.memberIds].reverse() }
          : container,
      ),
    };

    expect(isSameNormalized(layout, changed)).toBe(false);
  });
});

describe('finalizeOptionDrag', () => {
  test('returns null when the option has no container in the base layout', () => {
    const layout = buildLayout();
    const preview = buildLayout();

    expect(finalizeOptionDrag(layout, preview, 'missing')).toBeNull();
  });

  test('returns null when the option has no container in the preview layout', () => {
    const layout = buildLayout();
    const preview: NormalizedOptions = {
      ...layout,
      containers: layout.containers.map((container) => ({
        ...container,
        memberIds: container.memberIds.filter((id) => id !== 'opt-2'),
      })),
    };

    expect(finalizeOptionDrag(layout, preview, 'opt-2')).toBeNull();
  });

  test('reorders within the same container when the final container is unchanged (ungrouped rewrites paramOrder)', () => {
    const layout = buildLayout();
    const preview: NormalizedOptions = {
      ...layout,
      containers: layout.containers.map((container) =>
        container.label === 'Ungrouped'
          ? { ...container, memberIds: ['opt-1', 'opt-0'] }
          : container,
      ),
    };

    const result = finalizeOptionDrag(layout, preview, 'opt-0');

    expect(result).not.toBeNull();
    expect((result as NormalizedOptions).paramOrder).toEqual([
      'opt-1',
      'opt-0',
      'opt-2',
    ]);
  });

  test('moves into the Ungrouped container when the preview places it there', () => {
    const layout = buildLayout();
    const preview: NormalizedOptions = {
      ...layout,
      containers: layout.containers.map((container) => {
        if (container.label === 'Behavior')
          return { ...container, memberIds: [] };
        if (container.label === 'Ungrouped') {
          return { ...container, memberIds: ['opt-2', 'opt-0', 'opt-1'] };
        }
        return container;
      }),
    };

    const result = finalizeOptionDrag(layout, preview, 'opt-2');

    expect(result).not.toBeNull();
    const resolved = result as NormalizedOptions;
    expect(containerByLabel(resolved, 'Behavior').memberIds).toEqual([]);
    expect(resolved.paramOrder).toEqual(['opt-2', 'opt-0', 'opt-1']);
  });

  test('moves into a different named container', () => {
    const layout = buildLayout();
    const advanced = containerByLabel(layout, 'Advanced');
    const preview: NormalizedOptions = {
      ...layout,
      containers: layout.containers.map((container) => {
        if (container.label === 'Behavior')
          return { ...container, memberIds: [] };
        if (container.label === 'Advanced') {
          return { ...container, memberIds: ['opt-2'] };
        }
        return container;
      }),
    };

    const result = finalizeOptionDrag(layout, preview, 'opt-2');

    expect(result).not.toBeNull();
    const resolved = result as NormalizedOptions;
    expect(containerByLabel(resolved, 'Behavior').memberIds).toEqual([]);
    expect(containerByLabel(resolved, 'Advanced').memberIds).toEqual(['opt-2']);
    expect(advanced.memberIds).toEqual([]);
  });
});

describe('finalizeCategoryDrag', () => {
  test('returns null when the dragged container id has no label in the base layout', () => {
    const layout = buildLayout();

    expect(finalizeCategoryDrag(layout, layout, 'does-not-exist')).toBeNull();
  });

  test('returns null when the container is missing from the named preview containers', () => {
    const layout = buildLayout();
    const behavior = containerByLabel(layout, 'Behavior');
    const preview: NormalizedOptions = {
      ...layout,
      containers: layout.containers.filter(
        (container) => container.id !== behavior.id,
      ),
    };

    expect(finalizeCategoryDrag(layout, preview, behavior.id)).toBeNull();
  });

  test('reorders the category to match its preview position', () => {
    const layout = buildLayout();
    const behavior = containerByLabel(layout, 'Behavior');
    const preview: NormalizedOptions = {
      ...layout,
      containers: [...layout.containers].reverse(),
    };

    const result = finalizeCategoryDrag(layout, preview, behavior.id);

    expect(result).not.toBeNull();
    expect(
      (result as NormalizedOptions).containers.map(
        (container) => container.label,
      ),
    ).toEqual(['Advanced', 'Behavior', 'Ungrouped']);
  });
});
