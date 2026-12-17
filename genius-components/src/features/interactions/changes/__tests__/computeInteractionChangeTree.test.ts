import { describe, expect, test } from 'bun:test';

import type { Interaction, InteractionOption } from '@/shared';
import { computeInteractionChangeTree } from '../computeInteractionChangeTree';

const buildOption = (
  overrides: Partial<InteractionOption> = {},
): InteractionOption => ({
  info: 'Info',
  label: 'Label',
  meta: { type: 'PageVariable' },
  name: 'pageAction',
  ...overrides,
});

const buildInteraction = (
  overrides: Partial<Interaction> = {},
): Interaction => ({
  arguments: [{ option: 'pageAction', type: 'mutationFunction' }],
  description: 'Runs an action',
  function: '() => {}',
  label: 'Run Action',
  name: 'runAction',
  options: [buildOption()],
  type: 'NATIVE',
  version: '1.0',
  ...overrides,
});

const getGroup = (
  tree: ReturnType<typeof computeInteractionChangeTree>,
  groupId: string,
) => {
  const group = tree.groups.find((candidate) => candidate.groupId === groupId);

  if (!group) throw new Error(`missing group ${groupId}`);

  return group;
};

describe('computeInteractionChangeTree', () => {
  test('returns an empty tree when pristine or draft is null', () => {
    expect(computeInteractionChangeTree(null, buildInteraction())).toEqual({
      count: 0,
      groups: [],
    });
    expect(computeInteractionChangeTree(buildInteraction(), null)).toEqual({
      count: 0,
      groups: [],
    });
    expect(computeInteractionChangeTree(null, null)).toEqual({
      count: 0,
      groups: [],
    });
  });

  test('reports zero total count and zero-count groups when nothing changed', () => {
    const interaction = buildInteraction();
    const tree = computeInteractionChangeTree(interaction, buildInteraction());

    expect(tree.count).toBe(0);
    tree.groups.forEach((group) => expect(group.count).toBe(0));
  });

  describe('details group', () => {
    test('emits a label change', () => {
      const tree = computeInteractionChangeTree(
        buildInteraction(),
        buildInteraction({ label: 'Run Action Now' }),
      );
      const group = getGroup(tree, 'details');

      expect(group.count).toBe(1);
      expect(group.items).toEqual([
        {
          id: 'label',
          kind: 'modified',
          label: 'Label',
          next: 'Run Action Now',
          previous: 'Run Action',
          revertTarget: { field: 'label', group: 'details' },
        },
      ]);
    });

    test('emits a description change', () => {
      const tree = computeInteractionChangeTree(
        buildInteraction(),
        buildInteraction({ description: 'Runs an action, updated' }),
      );
      const group = getGroup(tree, 'details');

      expect(group.count).toBe(1);
      expect(group.items[0]).toEqual({
        id: 'description',
        kind: 'modified',
        label: 'Description',
        next: 'Runs an action, updated',
        previous: 'Runs an action',
        revertTarget: { field: 'description', group: 'details' },
      });
    });

    test('emits both label and description changes', () => {
      const tree = computeInteractionChangeTree(
        buildInteraction(),
        buildInteraction({
          description: 'New description',
          label: 'New label',
        }),
      );

      expect(getGroup(tree, 'details').count).toBe(2);
    });

    test('emits an index change, formatting undefined as an empty string', () => {
      const tree = computeInteractionChangeTree(
        buildInteraction(),
        buildInteraction({ index: 2 }),
      );
      const group = getGroup(tree, 'details');

      expect(group.count).toBe(1);
      expect(group.items).toEqual([
        {
          id: 'index',
          kind: 'modified',
          label: 'Index',
          next: '2',
          previous: '',
          revertTarget: { field: 'index', group: 'details' },
        },
      ]);
    });

    test('places the index item between label and description', () => {
      const tree = computeInteractionChangeTree(
        buildInteraction(),
        buildInteraction({
          description: 'New description',
          index: 1,
          label: 'New label',
        }),
      );

      expect(getGroup(tree, 'details').items.map((item) => item.id)).toEqual([
        'label',
        'index',
        'description',
      ]);
    });
  });

  describe('function group', () => {
    test('is empty when the function string is unchanged', () => {
      const tree = computeInteractionChangeTree(
        buildInteraction(),
        buildInteraction(),
      );
      const group = getGroup(tree, 'function');

      expect(group.count).toBe(0);
      expect(group.codeHunk).toBeUndefined();
    });

    test('emits a code hunk with a delta when the function string changed', () => {
      const tree = computeInteractionChangeTree(
        buildInteraction({ function: '() => {}' }),
        buildInteraction({ function: '(url) => {\n  history.push(url);\n}' }),
      );
      const group = getGroup(tree, 'function');

      expect(group.count).toBe(1);
      expect(group.codeHunk).toEqual({
        delta: { added: 3, removed: 1 },
        id: 'function',
        modified: '(url) => {\n  history.push(url);\n}',
        original: '() => {}',
        summary: 'function',
      });
    });
  });

  describe('options group', () => {
    test('is empty when options are unchanged', () => {
      const tree = computeInteractionChangeTree(
        buildInteraction(),
        buildInteraction(),
      );

      expect(getGroup(tree, 'options').count).toBe(0);
    });

    test('emits an added option', () => {
      const tree = computeInteractionChangeTree(
        buildInteraction({ options: [] }),
        buildInteraction({ options: [buildOption({ name: 'newOption' })] }),
      );
      const group = getGroup(tree, 'options');

      expect(group.count).toBe(1);
      expect(group.items).toEqual([
        {
          id: 'added:newOption',
          kind: 'added',
          label: 'newOption',
          revertTarget: { group: 'options', name: 'newOption' },
        },
      ]);
    });

    test('emits a removed option', () => {
      const tree = computeInteractionChangeTree(
        buildInteraction({ options: [buildOption({ name: 'oldOption' })] }),
        buildInteraction({ options: [] }),
      );
      const group = getGroup(tree, 'options');

      expect(group.count).toBe(1);
      expect(group.items).toEqual([
        {
          id: 'removed:oldOption',
          kind: 'removed',
          label: 'oldOption',
          revertTarget: { group: 'options', name: 'oldOption' },
        },
      ]);
    });

    test('emits a modified option with one child per changed field', () => {
      const previousOption = buildOption({
        info: 'The source option',
        label: 'Source',
        meta: { type: 'PageVariable' },
        name: 'source',
      });
      const nextOption = buildOption({
        configuration: {
          dependsOn: [{ action: 'update', option: 'other' }],
        },
        info: 'The source option (updated)',
        label: 'Source field',
        meta: {
          hidden: true,
          source: 'otherOption',
          type: 'PageVariable2',
          validations: { required: true },
        },
        name: 'source',
      });

      const tree = computeInteractionChangeTree(
        buildInteraction({ options: [previousOption] }),
        buildInteraction({ options: [nextOption] }),
      );
      const group = getGroup(tree, 'options');

      expect(group.count).toBe(1);
      expect(group.items).toHaveLength(1);
      const [item] = group.items;
      expect(item.kind).toBe('modified');
      expect(item.label).toBe('source');
      expect(item.revertTarget).toEqual({ group: 'options', name: 'source' });
      expect(item.children?.map((child) => child.id).sort()).toEqual(
        [
          'label',
          'info',
          'meta.type',
          'meta.source',
          'meta.validations.required',
          'meta.hidden',
          'configuration.dependsOn',
        ].sort(),
      );
    });

    test('emits a Hidden child when meta.hidden is cleared', () => {
      const tree = computeInteractionChangeTree(
        buildInteraction({
          options: [
            buildOption({
              meta: { hidden: true, type: 'Dependency' },
              name: 'i18n',
            }),
          ],
        }),
        buildInteraction({
          options: [
            buildOption({ meta: { type: 'Dependency' }, name: 'i18n' }),
          ],
        }),
      );
      const [item] = getGroup(tree, 'options').items;

      expect(item.children).toEqual([
        {
          id: 'meta.hidden',
          kind: 'modified',
          label: 'Hidden',
          next: undefined,
          previous: 'true',
        },
      ]);
    });

    test('emits nothing for an option present on both sides with identical fields', () => {
      const tree = computeInteractionChangeTree(
        buildInteraction({ options: [buildOption()] }),
        buildInteraction({ options: [buildOption()] }),
      );

      expect(getGroup(tree, 'options').count).toBe(0);
    });

    test('emits a single reordered item when the option set is unchanged but the sequence differs (does not strand dirty-but-count-0)', () => {
      const first = buildOption({ name: 'first' });
      const second = buildOption({ name: 'second' });

      const tree = computeInteractionChangeTree(
        buildInteraction({ options: [first, second] }),
        buildInteraction({ options: [second, first] }),
      );
      const group = getGroup(tree, 'options');

      expect(group.count).toBe(1);
      expect(group.items).toEqual([
        { id: 'reordered:options', kind: 'reordered', label: 'Reordered' },
      ]);
      expect(group.items[0].revertTarget).toBeUndefined();
    });

    test('emits both the reordered item and modified items when a reorder is paired with a field change', () => {
      const first = buildOption({ name: 'first' });
      const second = buildOption({ name: 'second' });
      const changedSecond = { ...second, label: 'Second (updated)' };

      const tree = computeInteractionChangeTree(
        buildInteraction({ options: [first, second] }),
        buildInteraction({ options: [changedSecond, first] }),
      );
      const group = getGroup(tree, 'options');

      expect(group.count).toBe(2);
      expect([...group.items.map((item) => item.kind)].sort()).toEqual([
        'modified',
        'reordered',
      ]);
    });

    test('does not emit a reordered item when the option set itself changed', () => {
      const tree = computeInteractionChangeTree(
        buildInteraction({ options: [buildOption({ name: 'first' })] }),
        buildInteraction({ options: [buildOption({ name: 'second' })] }),
      );
      const group = getGroup(tree, 'options');

      expect(group.items.some((item) => item.kind === 'reordered')).toBe(false);
    });
  });

  describe('arguments group', () => {
    test('is empty when arguments are unchanged', () => {
      const tree = computeInteractionChangeTree(
        buildInteraction(),
        buildInteraction(),
      );

      expect(getGroup(tree, 'arguments').count).toBe(0);
    });

    test('emits an added argument', () => {
      const tree = computeInteractionChangeTree(
        buildInteraction({ arguments: [] }),
        buildInteraction({
          arguments: [{ option: 'pageAction', type: 'mutationFunction' }],
        }),
      );
      const group = getGroup(tree, 'arguments');

      expect(group.count).toBe(1);
      expect(group.items).toEqual([
        {
          id: 'added:0',
          kind: 'added',
          label: 'mutationFunction → pageAction (argument 1)',
        },
      ]);
    });

    test('emits a removed argument', () => {
      const tree = computeInteractionChangeTree(
        buildInteraction({
          arguments: [{ option: 'pageAction', type: 'mutationFunction' }],
        }),
        buildInteraction({ arguments: [] }),
      );
      const group = getGroup(tree, 'arguments');

      expect(group.count).toBe(1);
      expect(group.items).toEqual([
        {
          id: 'removed:0',
          kind: 'removed',
          label: 'mutationFunction → pageAction (argument 1)',
        },
      ]);
    });

    test('emits a modified argument with one child per changed field', () => {
      const tree = computeInteractionChangeTree(
        buildInteraction({
          arguments: [{ option: 'pageAction', type: 'mutationFunction' }],
        }),
        buildInteraction({
          arguments: [{ option: 'input', type: 'mutationVariables' }],
        }),
      );
      const group = getGroup(tree, 'arguments');

      expect(group.count).toBe(1);
      const [item] = group.items;
      expect(item.kind).toBe('modified');
      expect(item.label).toBe('mutationVariables → input (argument 1)');
      expect(item.revertTarget).toBeUndefined();
      expect(item.children).toEqual([
        {
          id: 'type',
          kind: 'modified',
          label: 'Type',
          next: 'mutationVariables',
          previous: 'mutationFunction',
        },
        {
          id: 'option',
          kind: 'modified',
          label: 'Option',
          next: 'input',
          previous: 'pageAction',
        },
      ]);
    });

    test('describes an argument with no option as just its type', () => {
      const tree = computeInteractionChangeTree(
        buildInteraction({ arguments: [{ option: 'pageAction', type: 'a' }] }),
        buildInteraction({ arguments: [{ option: '', type: 'b' }] }),
      );

      expect(getGroup(tree, 'arguments').items[0].label).toBe('b (argument 1)');
    });

    test('disambiguates a middle-removed argument from the modified row it shifts into', () => {
      const tree = computeInteractionChangeTree(
        buildInteraction({
          arguments: [
            { option: 'a', type: 'a' },
            { option: 'b', type: 'b' },
            { option: 'c', type: 'c' },
          ],
        }),
        buildInteraction({
          arguments: [
            { option: 'a', type: 'a' },
            { option: 'c', type: 'c' },
          ],
        }),
      );
      const group = getGroup(tree, 'arguments');

      const labels = group.items.map((item) => item.label);
      expect(new Set(labels).size).toBe(labels.length);
      expect(group.items.every((item) => item.revertTarget === undefined)).toBe(
        true,
      );
    });

    test('emits nothing for an argument present on both sides with identical fields', () => {
      const tree = computeInteractionChangeTree(
        buildInteraction(),
        buildInteraction(),
      );

      expect(getGroup(tree, 'arguments').count).toBe(0);
    });

    test('emits a single reordered item when the argument multiset is unchanged but the sequence differs (no positional-modified noise)', () => {
      const tree = computeInteractionChangeTree(
        buildInteraction({
          arguments: [
            { option: 'a', type: 'a' },
            { option: 'b', type: 'b' },
          ],
        }),
        buildInteraction({
          arguments: [
            { option: 'b', type: 'b' },
            { option: 'a', type: 'a' },
          ],
        }),
      );
      const group = getGroup(tree, 'arguments');

      expect(group.count).toBe(1);
      expect(group.items).toEqual([
        { id: 'reordered:arguments', kind: 'reordered', label: 'Reordered' },
      ]);
    });

    test('detects a pure reorder by multiset even with duplicate argument shapes', () => {
      const tree = computeInteractionChangeTree(
        buildInteraction({
          arguments: [
            { option: 'a', type: 'a' },
            { option: 'a', type: 'a' },
            { option: 'b', type: 'b' },
          ],
        }),
        buildInteraction({
          arguments: [
            { option: 'a', type: 'a' },
            { option: 'b', type: 'b' },
            { option: 'a', type: 'a' },
          ],
        }),
      );
      const group = getGroup(tree, 'arguments');

      expect(group.count).toBe(1);
      expect(group.items[0].kind).toBe('reordered');
    });

    test('still emits positional diffs when the argument multiset itself changed', () => {
      const tree = computeInteractionChangeTree(
        buildInteraction({
          arguments: [
            { option: 'a', type: 'a' },
            { option: 'b', type: 'b' },
          ],
        }),
        buildInteraction({
          arguments: [
            { option: 'b', type: 'b' },
            { option: 'c', type: 'c' },
          ],
        }),
      );
      const group = getGroup(tree, 'arguments');

      expect(group.items.some((item) => item.kind === 'reordered')).toBe(false);
      expect(group.count).toBeGreaterThan(0);
    });
  });

  test('sums the total count across all groups', () => {
    const tree = computeInteractionChangeTree(
      buildInteraction(),
      buildInteraction({
        function: '(url) => {\n  history.push(url);\n}',
        label: 'New label',
        options: [],
      }),
    );

    expect(tree.count).toBe(3);
  });
});
