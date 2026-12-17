import { beforeEach, describe, expect, test } from 'bun:test';

import {
  computeChangeTree,
  TAB_FIELDS,
  type ChangeGroup,
  type ChangeItem,
  type ChangeKind,
  type EditorTab,
  type RevertTarget,
} from '@/lib/changes';
import type { DependencySpec } from '@/lib/dependencies';
import type { Widget, WidgetOptionsCategory, WidgetParam } from '@/shared';
import { useEditorStore } from '@/stores/editorStore';
import { useWidgetStore } from '@/stores/widgetStore';
import { parseField, serializeField } from '../fieldCodec';

const pristineParams: WidgetParam[] = [
  { default: 'A', label: 'Alpha', name: 'alpha', type: 'variable' },
  { default: 'D', label: 'Delta', name: 'delta', type: 'variable' },
  { label: 'Beta', name: 'beta', type: 'toggle', value: false },
];

const pristineCategories: WidgetOptionsCategory[] = [
  { expanded: true, label: 'General', members: ['alpha', 'delta'] },
];

const pristineDependencies: DependencySpec[] = [
  { imports: ['debounce'], label: 'Lodash', package: 'lodash' },
];

const pristineWidget: Widget = {
  category: 'Inputs',
  dependencies: serializeField(pristineDependencies),
  description: 'A test widget for revert round-trips.',
  jss: '.root {\n  color: red;\n}\n',
  jsx: 'export default function Widget() {\n  return null;\n}\n',
  metadata: '{"allowedTypes":["text"]}',
  name: 'RevertRoundTripWidget',
  optionsCategories: serializeField(pristineCategories),
  pagevariables: serializeField({
    existingVar: { kind: 'GlobalVariable', name: 'existingVar' },
  }),
  params: serializeField(pristineParams),
  triggers: serializeField(['onLoad']),
  type: 'component',
};

const selectPristineWidget = (): void => {
  useWidgetStore.setState({ widgets: [pristineWidget] });
  useEditorStore.getState().select(pristineWidget.name);
};

beforeEach(() => {
  selectPristineWidget();
});

const requireDraft = (): Widget => {
  const { draft } = useEditorStore.getState();
  if (!draft) throw new Error('expected a draft widget');
  return draft;
};

const findTopLevelTargets = (
  groups: ChangeGroup[],
  fieldKey: keyof Widget,
): { kind: ChangeKind; revertTarget: RevertTarget }[] => {
  const isRevertible = (
    item: ChangeItem,
  ): item is ChangeItem & { revertTarget: RevertTarget } =>
    item.location.fieldKey === fieldKey && item.revertTarget !== undefined;

  return groups.flatMap((group) => [
    ...group.items
      .filter(isRevertible)
      .map((item) => ({ kind: item.kind, revertTarget: item.revertTarget })),
    ...group.codeHunks
      .filter((hunk) => hunk.location.fieldKey === fieldKey)
      .map((hunk) => ({ kind: hunk.kind, revertTarget: hunk.revertTarget })),
  ]);
};

interface FamilyCase {
  applyEdit: () => void;
  expectedKind: ChangeKind;
  fieldKey: keyof Widget;
  name: string;
  tab: EditorTab;
}

const setDraftField = <Key extends keyof Widget>(
  key: Key,
  value: Widget[Key],
): void => {
  useEditorStore.getState().setDraftField(key, value);
};

const familyCases: FamilyCase[] = [
  {
    applyEdit: () => setDraftField('displayName', 'New Display Name'),
    expectedKind: 'modified',
    fieldKey: 'displayName',
    name: 'optional metadata scalar: displayName (unset in pristine)',
    tab: 'metadata',
  },
  {
    applyEdit: () => setDraftField('icon', 'icon.svg'),
    expectedKind: 'modified',
    fieldKey: 'icon',
    name: 'optional metadata scalar: icon (unset in pristine)',
    tab: 'metadata',
  },
  {
    applyEdit: () => setDraftField('purpose', 'A purpose statement'),
    expectedKind: 'modified',
    fieldKey: 'purpose',
    name: 'optional metadata scalar: purpose (unset in pristine)',
    tab: 'metadata',
  },
  {
    applyEdit: () => setDraftField('instructions', 'Follow these steps'),
    expectedKind: 'modified',
    fieldKey: 'instructions',
    name: 'optional metadata scalar: instructions (unset in pristine)',
    tab: 'metadata',
  },
  {
    applyEdit: () => setDraftField('tags', 'a,b,c'),
    expectedKind: 'modified',
    fieldKey: 'tags',
    name: 'optional metadata scalar: tags (unset in pristine)',
    tab: 'metadata',
  },
  {
    applyEdit: () => setDraftField('category', 'Outputs'),
    expectedKind: 'modified',
    fieldKey: 'category',
    name: 'required scalar: category',
    tab: 'metadata',
  },
  {
    applyEdit: () => setDraftField('description', 'Updated description'),
    expectedKind: 'modified',
    fieldKey: 'description',
    name: 'required scalar: description',
    tab: 'metadata',
  },
  {
    applyEdit: () => setDraftField('type', 'widget'),
    expectedKind: 'modified',
    fieldKey: 'type',
    name: 'required scalar: type',
    tab: 'metadata',
  },
  {
    applyEdit: () =>
      setDraftField('metadata', '{"allowedTypes":["text","number"]}'),
    expectedKind: 'modified',
    fieldKey: 'metadata',
    name: 'code-hunk field: metadata',
    tab: 'metadata',
  },
  {
    applyEdit: () =>
      setDraftField(
        'jsx',
        requireDraft().jsx.replace('return null;', 'return <div />;'),
      ),
    expectedKind: 'modified',
    fieldKey: 'jsx',
    name: 'code field: jsx',
    tab: 'code',
  },
  {
    applyEdit: () =>
      setDraftField(
        'jss',
        requireDraft().jss.replace('color: red;', 'color: blue;'),
      ),
    expectedKind: 'modified',
    fieldKey: 'jss',
    name: 'code field: jss',
    tab: 'code',
  },
  {
    applyEdit: () => setDraftField('prefab', 'export const prefab = "new";\n'),
    expectedKind: 'added',
    fieldKey: 'prefab',
    name: 'opaque field: prefab (unset in pristine)',
    tab: 'prefab',
  },
  {
    applyEdit: () =>
      setDraftField('example', 'export const example = "new";\n'),
    expectedKind: 'added',
    fieldKey: 'example',
    name: 'opaque field: example (unset in pristine)',
    tab: 'example',
  },
  {
    applyEdit: () => {
      const params = parseField<WidgetParam[]>(requireDraft().params).map(
        (param) =>
          param.name === 'alpha' ? { ...param, label: 'Alpha Updated' } : param,
      );
      setDraftField('params', serializeField(params));
    },
    expectedKind: 'modified',
    fieldKey: 'params',
    name: 'array family: params (option content edit)',
    tab: 'options',
  },
  {
    applyEdit: () => {
      const categories = parseField<WidgetOptionsCategory[]>(
        requireDraft().optionsCategories,
      ).map((category) =>
        category.label === 'General'
          ? { ...category, expanded: false }
          : category,
      );
      setDraftField('optionsCategories', serializeField(categories));
    },
    expectedKind: 'modified',
    fieldKey: 'optionsCategories',
    name: 'array family: optionsCategories (category property edit)',
    tab: 'options',
  },
  {
    applyEdit: () => {
      const triggers = parseField<string[]>(requireDraft().triggers);
      setDraftField('triggers', serializeField([...triggers, 'onSubmit']));
    },
    expectedKind: 'added',
    fieldKey: 'triggers',
    name: 'array family: triggers (add)',
    tab: 'data',
  },
  {
    applyEdit: () => {
      const dependencies = parseField<DependencySpec[]>(
        requireDraft().dependencies,
      ).map((dependency) =>
        dependency.package === 'lodash'
          ? { ...dependency, label: 'Lodash Updated' }
          : dependency,
      );
      setDraftField('dependencies', serializeField(dependencies));
    },
    expectedKind: 'modified',
    fieldKey: 'dependencies',
    name: 'array family: dependencies (property edit)',
    tab: 'code',
  },
  {
    applyEdit: () => {
      const pagevariables = parseField<Record<string, unknown>>(
        requireDraft().pagevariables,
      );
      setDraftField(
        'pagevariables',
        serializeField({
          ...pagevariables,
          newVar: { kind: 'GlobalVariable', name: 'newVar' },
        }),
      );
    },
    expectedKind: 'added',
    fieldKey: 'pagevariables',
    name: 'record family: pagevariables (add)',
    tab: 'data',
  },
];

const coveredTabFields = [...new Set(Object.values(TAB_FIELDS).flat())].sort();

describe('revert round-trip matrix: coverage is data-driven', () => {
  test('every field TAB_FIELDS declares has a matrix row', () => {
    const matrixFields = [
      ...new Set(familyCases.map((entry) => entry.fieldKey)),
    ].sort();

    expect(matrixFields).toEqual(coveredTabFields);
  });

  test('the matrix has no duplicate or unexpected rows', () => {
    expect(familyCases.map((entry) => entry.fieldKey).sort()).toEqual(
      coveredTabFields,
    );
  });
});

describe('revert round-trip matrix: change + revert restores byte-equal pristine', () => {
  familyCases.forEach((familyCase) => {
    test(familyCase.name, () => {
      const pristine = useEditorStore.getState().pristine;
      if (!pristine) throw new Error('expected a pristine widget');

      familyCase.applyEdit();

      const draftAfterEdit = requireDraft();
      const treeAfterEdit = computeChangeTree(pristine, draftAfterEdit);
      const groupForTab = treeAfterEdit.find(
        (group) => group.tab === familyCase.tab,
      );
      if (!groupForTab) throw new Error(`expected a ${familyCase.tab} group`);

      const targets = findTopLevelTargets([groupForTab], familyCase.fieldKey);

      expect(targets.length).toBeGreaterThan(0);
      expect(
        targets.every((target) => target.kind === familyCase.expectedKind),
      ).toBe(true);

      targets.forEach((target) =>
        useEditorStore.getState().revertTarget(target.revertTarget),
      );

      const state = useEditorStore.getState();
      const revertedDraft = requireDraft();

      expect(JSON.stringify(revertedDraft)).toBe(JSON.stringify(pristine));
      expect(state.dirty).toBe(false);

      const treeAfterRevert = computeChangeTree(pristine, revertedDraft);
      expect(treeAfterRevert.every((group) => group.count === 0)).toBe(true);
    });
  });
});

describe('revert round-trip: prefab/example defined-value round-trip (no regression)', () => {
  const definedWidget: Widget = {
    ...pristineWidget,
    example: 'export const example = "old";\n',
    prefab: 'export const prefab = "old";\n',
  };

  beforeEach(() => {
    useWidgetStore.setState({ widgets: [definedWidget] });
    useEditorStore.getState().select(definedWidget.name);
  });

  (['prefab', 'example'] as const).forEach((fieldKey) => {
    test(`reverting an edited ${fieldKey} restores the defined pristine string exactly`, () => {
      const pristine = useEditorStore.getState().pristine;
      if (!pristine) throw new Error('expected a pristine widget');

      expect(pristine[fieldKey]).toBe(definedWidget[fieldKey]);

      setDraftField(fieldKey, `export const ${fieldKey} = "new";\n`);

      const draftAfterEdit = requireDraft();
      const treeAfterEdit = computeChangeTree(pristine, draftAfterEdit);
      const group = treeAfterEdit.find(
        (candidate) => candidate.tab === fieldKey,
      );
      const hunk = group?.codeHunks.find(
        (candidate) => candidate.location.fieldKey === fieldKey,
      );
      if (!hunk) throw new Error(`expected a ${fieldKey} code hunk`);

      useEditorStore.getState().revertTarget(hunk.revertTarget);

      const revertedDraft = requireDraft();

      expect(revertedDraft[fieldKey]).toBe(definedWidget[fieldKey]);
      expect(JSON.stringify(revertedDraft)).toBe(JSON.stringify(pristine));
      expect(useEditorStore.getState().dirty).toBe(false);

      const treeAfterRevert = computeChangeTree(pristine, revertedDraft);
      expect(treeAfterRevert.every((candidate) => candidate.count === 0)).toBe(
        true,
      );
    });
  });
});

describe('revert round-trip: the prefab/example unset regression (code-hunk path)', () => {
  (['prefab', 'example'] as const).forEach((fieldKey) => {
    test(`reverting an edited ${fieldKey} restores the unset (undefined) pristine value, not an empty string`, () => {
      const pristine = useEditorStore.getState().pristine;
      if (!pristine) throw new Error('expected a pristine widget');

      expect(pristine[fieldKey]).toBeUndefined();

      setDraftField(fieldKey, `export const ${fieldKey} = "new";\n`);

      const draftAfterEdit = requireDraft();
      const treeAfterEdit = computeChangeTree(pristine, draftAfterEdit);
      const group = treeAfterEdit.find(
        (candidate) => candidate.tab === fieldKey,
      );
      const hunk = group?.codeHunks.find(
        (candidate) => candidate.location.fieldKey === fieldKey,
      );
      if (!hunk) throw new Error(`expected a ${fieldKey} code hunk`);

      useEditorStore.getState().revertTarget(hunk.revertTarget);

      const revertedDraft = requireDraft();

      expect(revertedDraft[fieldKey]).toBeUndefined();
      expect(useEditorStore.getState().dirty).toBe(false);

      const treeAfterRevert = computeChangeTree(pristine, revertedDraft);
      expect(treeAfterRevert.every((candidate) => candidate.count === 0)).toBe(
        true,
      );
    });
  });
});

describe('revert round-trip: the displayName regression this fix addresses', () => {
  test('reverting an edited displayName restores the unset (undefined) pristine value, not an empty string', () => {
    const pristine = useEditorStore.getState().pristine;
    if (!pristine) throw new Error('expected a pristine widget');

    expect(pristine.displayName).toBeUndefined();

    setDraftField('displayName', 'New Display Name');

    const draftAfterEdit = requireDraft();
    const treeAfterEdit = computeChangeTree(pristine, draftAfterEdit);
    const metadataGroup = treeAfterEdit.find(
      (group) => group.tab === 'metadata',
    );
    const displayNameItem = metadataGroup?.items.find(
      (item) => item.location.fieldKey === 'displayName',
    );
    if (!displayNameItem?.revertTarget) {
      throw new Error('expected a displayName revert target');
    }

    useEditorStore.getState().revertTarget(displayNameItem.revertTarget);

    const revertedDraft = requireDraft();

    expect(revertedDraft.displayName).toBeUndefined();
    expect(useEditorStore.getState().dirty).toBe(false);

    const treeAfterRevert = computeChangeTree(pristine, revertedDraft);
    expect(treeAfterRevert.every((group) => group.count === 0)).toBe(true);
  });
});

const findReorderItem = (
  groups: ChangeGroup[],
  predicate: (item: ChangeItem) => boolean,
): ChangeItem => {
  const optionsGroup = groups.find((group) => group.tab === 'options');
  const item = optionsGroup?.items.find(
    (candidate) => candidate.kind === 'reordered' && predicate(candidate),
  );
  if (!item) throw new Error('expected a reordered item');
  return item;
};

const revertAllRevertibleChildren = (item: ChangeItem): void => {
  (item.children ?? [])
    .filter((child) => child.revertTarget !== undefined)
    .forEach((child) => {
      if (child.revertTarget) {
        useEditorStore.getState().revertTarget(child.revertTarget);
      }
    });
};

describe('revert round-trip: per-item reorder revert converges (two items swap)', () => {
  const swapFixtureWidget: Widget = {
    ...pristineWidget,
    name: 'ReorderSwapFixtureWidget',
    optionsCategories: serializeField([
      { expanded: true, label: 'Alpha', members: ['p', 'q'] },
      { expanded: true, label: 'Beta', members: ['r', 's'] },
    ]),
    params: serializeField([
      { name: 'p', type: 'variable' },
      { name: 'q', type: 'variable' },
      { name: 'r', type: 'variable' },
      { name: 's', type: 'variable' },
      { name: 'x', type: 'variable' },
      { name: 'y', type: 'variable' },
    ]),
  };

  beforeEach(() => {
    useWidgetStore.setState({ widgets: [swapFixtureWidget] });
    useEditorStore.getState().select(swapFixtureWidget.name);
  });

  test('ungrouped params: swapping two items exposes a per-item revertTarget on each that converges to pristine', () => {
    const pristine = useEditorStore.getState().pristine;
    if (!pristine) throw new Error('expected a pristine widget');

    const params = parseField<WidgetParam[]>(requireDraft().params).map(
      (param) => {
        if (param.name === 'x') return { ...param, name: 'y' };
        if (param.name === 'y') return { ...param, name: 'x' };
        return param;
      },
    );
    setDraftField('params', serializeField(params));

    const tree = computeChangeTree(pristine, requireDraft());
    const item = findReorderItem(
      tree,
      (candidate) =>
        candidate.location.fieldKey === 'params' &&
        candidate.location.subKey === undefined,
    );
    const revertible = (item.children ?? []).filter(
      (child) => child.revertTarget !== undefined,
    );

    expect(item.children?.length).toBe(2);
    expect(revertible.length).toBe(2);
    expect(
      revertible.every(
        (child) => child.revertTarget?.kind === 'reorder-ungrouped',
      ),
    ).toBe(true);

    revertAllRevertibleChildren(item);

    const revertedDraft = requireDraft();

    expect(JSON.stringify(revertedDraft)).toBe(JSON.stringify(pristine));
    expect(useEditorStore.getState().dirty).toBe(false);
  });

  test("category members: swapping two items in 'Alpha' exposes a per-item revertTarget on each that converges to pristine", () => {
    const pristine = useEditorStore.getState().pristine;
    if (!pristine) throw new Error('expected a pristine widget');

    const categories = parseField<WidgetOptionsCategory[]>(
      requireDraft().optionsCategories,
    ).map((category) =>
      category.label === 'Alpha'
        ? { ...category, members: ['q', 'p'] }
        : category,
    );
    setDraftField('optionsCategories', serializeField(categories));

    const tree = computeChangeTree(pristine, requireDraft());
    const item = findReorderItem(
      tree,
      (candidate) =>
        candidate.location.fieldKey === 'optionsCategories' &&
        candidate.location.subKey === 'Alpha',
    );
    const revertible = (item.children ?? []).filter(
      (child) => child.revertTarget !== undefined,
    );

    expect(item.children?.length).toBe(2);
    expect(revertible.length).toBe(2);
    expect(
      revertible.every(
        (child) => child.revertTarget?.kind === 'reorder-members',
      ),
    ).toBe(true);

    revertAllRevertibleChildren(item);

    const revertedDraft = requireDraft();

    expect(JSON.stringify(revertedDraft)).toBe(JSON.stringify(pristine));
    expect(useEditorStore.getState().dirty).toBe(false);
  });

  test('categories list: swapping two categories exposes a per-item revertTarget on each that converges to pristine', () => {
    const pristine = useEditorStore.getState().pristine;
    if (!pristine) throw new Error('expected a pristine widget');

    const categories = parseField<WidgetOptionsCategory[]>(
      requireDraft().optionsCategories,
    ).reverse();
    setDraftField('optionsCategories', serializeField(categories));

    const tree = computeChangeTree(pristine, requireDraft());
    const item = findReorderItem(
      tree,
      (candidate) =>
        candidate.location.fieldKey === 'optionsCategories' &&
        candidate.location.subKey === undefined,
    );
    const revertible = (item.children ?? []).filter(
      (child) => child.revertTarget !== undefined,
    );

    expect(item.children?.length).toBe(2);
    expect(revertible.length).toBe(2);
    expect(
      revertible.every(
        (child) => child.revertTarget?.kind === 'reorder-categories',
      ),
    ).toBe(true);

    revertAllRevertibleChildren(item);

    const revertedDraft = requireDraft();

    expect(JSON.stringify(revertedDraft)).toBe(JSON.stringify(pristine));
    expect(useEditorStore.getState().dirty).toBe(false);
  });
});

interface DisplacementScenario {
  applyEdit: () => void;
  findItem: (tree: ChangeGroup[]) => ChangeItem;
  fixtureName: string;
  name: string;
  stationaryLabel: string;
}

const buildDisplacementFixture = (suffix: string): Widget => ({
  ...pristineWidget,
  name: `DisplacementFixtureWidget${suffix}`,
  optionsCategories: serializeField([
    { expanded: true, label: 'Group', members: ['a', 'b', 'c', 'd', 'e'] },
    { expanded: true, label: 'A', members: [] },
    { expanded: true, label: 'B', members: [] },
    { expanded: true, label: 'C', members: [] },
    { expanded: true, label: 'D', members: [] },
    { expanded: true, label: 'E', members: [] },
  ]),
  params: serializeField(
    ['a', 'b', 'c', 'd', 'e', 'x', 'y', 'z', 'w', 'v'].map((paramName) => ({
      name: paramName,
      type: 'variable',
    })),
  ),
});

const displacementScenarios: DisplacementScenario[] = [
  {
    applyEdit: () => {
      const categories = parseField<WidgetOptionsCategory[]>(
        requireDraft().optionsCategories,
      ).map((category) =>
        category.label === 'Group'
          ? { ...category, members: ['a', 'b', 'e', 'd', 'c'] }
          : category,
      );
      setDraftField('optionsCategories', serializeField(categories));
    },
    findItem: (tree) =>
      findReorderItem(
        tree,
        (candidate) =>
          candidate.location.fieldKey === 'optionsCategories' &&
          candidate.location.subKey === 'Group',
      ),
    fixtureName: 'category-members',
    name: 'category members',
    stationaryLabel: 'd',
  },
  {
    applyEdit: () => {
      const order = ['x', 'z', 'y', 'w', 'v'];
      const currentNames = ['x', 'y', 'z', 'w', 'v'];
      const params = parseField<WidgetParam[]>(requireDraft().params).map(
        (param) =>
          currentNames.includes(param.name)
            ? { ...param, name: order[currentNames.indexOf(param.name)] }
            : param,
      );
      setDraftField('params', serializeField(params));
    },
    findItem: (tree) =>
      findReorderItem(
        tree,
        (candidate) =>
          candidate.location.fieldKey === 'params' &&
          candidate.location.subKey === undefined,
      ),
    fixtureName: 'ungrouped-params',
    name: 'ungrouped params',
    stationaryLabel: 'w',
  },
  {
    applyEdit: () => {
      const previousCategories = parseField<WidgetOptionsCategory[]>(
        requireDraft().optionsCategories,
      );
      const categories = ['Group', 'A', 'B', 'E', 'D', 'C'].map((label) => ({
        expanded: true,
        label,
        members:
          previousCategories.find((category) => category.label === label)
            ?.members ?? [],
      }));
      setDraftField('optionsCategories', serializeField(categories));
    },
    findItem: (tree) =>
      findReorderItem(
        tree,
        (candidate) =>
          candidate.location.fieldKey === 'optionsCategories' &&
          candidate.location.subKey === undefined,
      ),
    fixtureName: 'categories-list',
    name: 'categories list',
    stationaryLabel: 'D',
  },
];

describe('revert round-trip: per-item reorder revert fully converges under multi-item displacement', () => {
  displacementScenarios.forEach((scenario) => {
    const fixtureWidget = buildDisplacementFixture(scenario.fixtureName);

    const selectFixtureAndApplyEdit = (): Widget => {
      useWidgetStore.setState({ widgets: [fixtureWidget] });
      useEditorStore.getState().select(fixtureWidget.name);
      scenario.applyEdit();
      return requireDraft();
    };

    test(`${scenario.name}: every displaced item is exposed (no spurious unmoved row), and reverting all of them (in either order) reaches pristine`, () => {
      const draft = selectFixtureAndApplyEdit();
      const pristine = useEditorStore.getState().pristine;
      if (!pristine) throw new Error('expected a pristine widget');

      const tree = computeChangeTree(pristine, draft);
      const item = scenario.findItem(tree);
      const children = item.children ?? [];

      expect(
        children.find((child) => child.label === scenario.stationaryLabel),
      ).toBeUndefined();
      expect(children.length).toBeGreaterThan(1);
      expect(children.every((child) => child.revertTarget !== undefined)).toBe(
        true,
      );

      [children, [...children].reverse()].forEach((order) => {
        selectFixtureAndApplyEdit();

        order.forEach((child) => {
          if (!child.revertTarget) throw new Error('expected a revertTarget');
          useEditorStore.getState().revertTarget(child.revertTarget);
        });

        const revertedDraft = requireDraft();

        expect(JSON.stringify(revertedDraft)).toBe(JSON.stringify(pristine));
        expect(useEditorStore.getState().dirty).toBe(false);

        const treeAfterRevert = computeChangeTree(pristine, revertedDraft);
        expect(treeAfterRevert.every((group) => group.count === 0)).toBe(true);
      });
    });
  });
});

const rotateOnce = <Value>(items: Value[]): Value[] =>
  items.length > 1 ? [...items.slice(1), items[0]] : items;

describe('revert round-trip: per-item reorder revert converges across arbitrary permutations (property-style)', () => {
  const baseNames = ['a', 'b', 'c', 'd', 'e'];
  const permutationsToTest: string[][] = [
    ['a', 'c', 'b', 'e', 'd'],
    ['e', 'd', 'c', 'b', 'a'],
    ['b', 'a', 'd', 'e', 'c'],
    ['c', 'e', 'a', 'd', 'b'],
  ];

  permutationsToTest.forEach((permutation, index) => {
    test(`ungrouped params permutation #${index + 1} (${permutation.join(',')}) converges via per-item reverts in any order`, () => {
      const fixtureWidget: Widget = {
        ...pristineWidget,
        name: `PropertyFixtureWidget${index}`,
        params: serializeField(
          baseNames.map((name) => ({ name, type: 'variable' })),
        ),
      };

      const selectAndApply = (): Widget => {
        useWidgetStore.setState({ widgets: [fixtureWidget] });
        useEditorStore.getState().select(fixtureWidget.name);
        setDraftField(
          'params',
          serializeField(
            permutation.map((name) => ({ name, type: 'variable' })),
          ),
        );
        return requireDraft();
      };

      const draft = selectAndApply();
      const pristine = useEditorStore.getState().pristine;
      if (!pristine) throw new Error('expected a pristine widget');

      const tree = computeChangeTree(pristine, draft);
      const item = findReorderItem(
        tree,
        (candidate) =>
          candidate.location.fieldKey === 'params' &&
          candidate.location.subKey === undefined,
      );
      const children = item.children ?? [];

      expect(children.length).toBeGreaterThan(0);
      expect(children.every((child) => child.revertTarget !== undefined)).toBe(
        true,
      );

      [children, [...children].reverse(), rotateOnce(children)].forEach(
        (order) => {
          selectAndApply();

          order.forEach((child) => {
            if (!child.revertTarget) {
              throw new Error('expected a revertTarget');
            }
            useEditorStore.getState().revertTarget(child.revertTarget);
          });

          const revertedDraft = requireDraft();

          expect(JSON.stringify(revertedDraft)).toBe(JSON.stringify(pristine));
          expect(useEditorStore.getState().dirty).toBe(false);
        },
      );
    });
  });
});

describe('revert round-trip: order/reorder revert', () => {
  test('reverting a category member reorder restores the pristine member order', () => {
    const pristine = useEditorStore.getState().pristine;
    if (!pristine) throw new Error('expected a pristine widget');

    const categories = parseField<WidgetOptionsCategory[]>(
      requireDraft().optionsCategories,
    ).map((category) =>
      category.label === 'General'
        ? { ...category, members: ['delta', 'alpha'] }
        : category,
    );
    setDraftField('optionsCategories', serializeField(categories));

    const draftAfterEdit = requireDraft();
    const treeAfterEdit = computeChangeTree(pristine, draftAfterEdit);
    const optionsGroup = treeAfterEdit.find((group) => group.tab === 'options');
    const reorderItem = optionsGroup?.items.find(
      (item) => item.kind === 'reordered',
    );
    if (!reorderItem?.revertTarget) {
      throw new Error('expected a reorder revert target');
    }

    expect(reorderItem.revertTarget.kind).toBe('reorder-members');

    useEditorStore.getState().revertTarget(reorderItem.revertTarget);

    const revertedDraft = requireDraft();

    expect(JSON.stringify(revertedDraft)).toBe(JSON.stringify(pristine));
    expect(useEditorStore.getState().dirty).toBe(false);

    const treeAfterRevert = computeChangeTree(pristine, revertedDraft);
    expect(treeAfterRevert.every((group) => group.count === 0)).toBe(true);
  });
});

describe('revert round-trip: per-property option revert leaves sibling property changes intact', () => {
  const propertyFixtureWidget: Widget = {
    ...pristineWidget,
    name: 'OptionPropertyFixtureWidget',
    params: serializeField([
      { name: 'children', type: 'ReactNode' },
      { name: 'beta', type: 'toggle', value: false },
    ]),
  };

  beforeEach(() => {
    useWidgetStore.setState({ widgets: [propertyFixtureWidget] });
    useEditorStore.getState().select(propertyFixtureWidget.name);
  });

  const applyTwoPropertyChanges = (): void => {
    const params = parseField<WidgetParam[]>(requireDraft().params).map(
      (param) =>
        param.name === 'children'
          ? { ...param, label: 'Children', type: 'ReactNode1' }
          : param,
    );
    setDraftField('params', serializeField(params));
  };

  const findModifiedChildrenItem = (
    pristine: Widget,
    draft: Widget,
  ): ChangeItem => {
    const tree = computeChangeTree(pristine, draft);
    const optionsGroup = tree.find((group) => group.tab === 'options');
    const item = optionsGroup?.items.find(
      (candidate) =>
        candidate.kind === 'modified' &&
        candidate.location.subKey === 'children',
    );
    if (!item) throw new Error('expected a modified children item');
    return item;
  };

  test('the change tree exposes a parent array-item target and two child array-item-property targets', () => {
    const pristine = useEditorStore.getState().pristine;
    if (!pristine) throw new Error('expected a pristine widget');

    applyTwoPropertyChanges();

    const item = findModifiedChildrenItem(pristine, requireDraft());

    expect(item.revertTarget?.kind).toBe('array-item');
    expect(item.children?.length).toBe(2);

    const typeChild = item.children?.find((child) => child.label === 'type');
    const labelChild = item.children?.find((child) => child.label === 'label');

    expect(typeChild?.kind).toBe('modified');
    expect(typeChild?.revertTarget?.kind).toBe('array-item-property');
    expect(labelChild?.kind).toBe('added');
    expect(labelChild?.revertTarget?.kind).toBe('array-item-property');
  });

  test('reverting the modified type property only restores that property; the added label change survives', () => {
    const pristine = useEditorStore.getState().pristine;
    if (!pristine) throw new Error('expected a pristine widget');

    applyTwoPropertyChanges();

    const item = findModifiedChildrenItem(pristine, requireDraft());
    const typeChild = item.children?.find((child) => child.label === 'type');
    if (!typeChild?.revertTarget) throw new Error('expected a type target');

    useEditorStore.getState().revertTarget(typeChild.revertTarget);

    const revertedDraft = requireDraft();
    const children = parseField<WidgetParam[]>(revertedDraft.params).find(
      (param) => param.name === 'children',
    );

    expect(children?.type).toBe('ReactNode');
    expect(children?.label).toBe('Children');
    expect(useEditorStore.getState().dirty).toBe(true);

    const remainingItem = findModifiedChildrenItem(pristine, revertedDraft);

    expect(remainingItem.children?.length).toBe(1);
    expect(remainingItem.children?.[0].label).toBe('label');
  });

  test('reverting the added label property removes the key entirely; the modified type change survives', () => {
    const pristine = useEditorStore.getState().pristine;
    if (!pristine) throw new Error('expected a pristine widget');

    applyTwoPropertyChanges();

    const item = findModifiedChildrenItem(pristine, requireDraft());
    const labelChild = item.children?.find((child) => child.label === 'label');
    if (!labelChild?.revertTarget) throw new Error('expected a label target');

    useEditorStore.getState().revertTarget(labelChild.revertTarget);

    const revertedDraft = requireDraft();
    const children = parseField<WidgetParam[]>(revertedDraft.params).find(
      (param) => param.name === 'children',
    );

    expect(children).toEqual({ name: 'children', type: 'ReactNode1' });
    expect(Object.prototype.hasOwnProperty.call(children ?? {}, 'label')).toBe(
      false,
    );
    expect(useEditorStore.getState().dirty).toBe(true);

    const remainingItem = findModifiedChildrenItem(pristine, revertedDraft);

    expect(remainingItem.children?.length).toBe(1);
    expect(remainingItem.children?.[0].label).toBe('type');
  });

  test('reverting both child properties converges to byte-equal pristine', () => {
    const pristine = useEditorStore.getState().pristine;
    if (!pristine) throw new Error('expected a pristine widget');

    applyTwoPropertyChanges();

    const item = findModifiedChildrenItem(pristine, requireDraft());
    (item.children ?? []).forEach((child) => {
      if (!child.revertTarget) throw new Error('expected a revertTarget');
      useEditorStore.getState().revertTarget(child.revertTarget);
    });

    const revertedDraft = requireDraft();

    expect(JSON.stringify(revertedDraft)).toBe(JSON.stringify(pristine));
    expect(useEditorStore.getState().dirty).toBe(false);

    const treeAfterRevert = computeChangeTree(pristine, revertedDraft);
    expect(treeAfterRevert.every((group) => group.count === 0)).toBe(true);
  });

  test('reverting the parent array-item target restores the whole option in one shot', () => {
    const pristine = useEditorStore.getState().pristine;
    if (!pristine) throw new Error('expected a pristine widget');

    applyTwoPropertyChanges();

    const item = findModifiedChildrenItem(pristine, requireDraft());
    if (!item.revertTarget) throw new Error('expected a parent revertTarget');

    expect(item.revertTarget.kind).toBe('array-item');

    useEditorStore.getState().revertTarget(item.revertTarget);

    const revertedDraft = requireDraft();

    expect(JSON.stringify(revertedDraft)).toBe(JSON.stringify(pristine));
    expect(useEditorStore.getState().dirty).toBe(false);
  });
});
