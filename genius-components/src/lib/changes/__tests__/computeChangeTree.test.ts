import { describe, expect, test } from 'bun:test';

import {
  computeChangeTree,
  type ChangeGroup,
  type ChangeItem,
} from '@/lib/changes';
import { buildCategoryItems } from '../computeChangeTree';
import type { DependencySpec } from '@/lib/dependencies';
import type { Widget, WidgetOptionsCategory, WidgetParam } from '@/shared';
import {
  findOptionIdByOccurrence,
  matchPristineDraft,
  moveOption,
  normalize,
  reorderOptionInContainer,
  serialize,
  UNGROUPED_CONTAINER_ID,
  type NormalizedOptions,
} from '@/lib/options/normalizedOptions';
import { computeOrderMovers } from '@/lib/changes/orderMovers';
import { parseField, setCategories, setParams } from '../fieldCodec';
import {
  duplicateNameWidget,
  interleavedWidget,
  multiFileUpload,
  namelessWidget,
} from '../fixtures';

const codeGroupItems = (pristine: Widget, draft: Widget): ChangeItem[] => {
  const group = computeChangeTree(pristine, draft).find(
    (candidate: ChangeGroup) => candidate.tab === 'code',
  );

  return group ? group.items : [];
};

const dataGroupItems = (pristine: Widget, draft: Widget): ChangeItem[] => {
  const group = computeChangeTree(pristine, draft).find(
    (candidate: ChangeGroup) => candidate.tab === 'data',
  );

  return group ? group.items : [];
};

const reorderCategoryMembers = (
  widget: Widget,
  label: string,
  members: string[],
): Widget =>
  setCategories(
    widget,
    parseField<WidgetOptionsCategory[]>(widget.optionsCategories).map(
      (category) =>
        category.label === label ? { ...category, members } : category,
    ),
  );

const commitUngroupedReorder = (
  widget: Widget,
  name: string,
  targetIndex: number,
): Widget => {
  const normalized = normalize(widget.params, widget.optionsCategories);
  if (normalized === null) throw new Error('expected normalize to succeed');

  const id = findOptionIdByOccurrence(normalized, name, 0);
  if (id === null) throw new Error(`expected an option named ${name}`);

  const reordered = reorderOptionInContainer({
    id,
    normalized,
    targetIndex,
  });
  const { categoriesJson, paramsJson } = serialize(reordered, {
    pristineCategoriesJson: widget.optionsCategories,
    pristineParamsJson: widget.params,
  });

  return { ...widget, optionsCategories: categoriesJson, params: paramsJson };
};

const reorderedItems = (pristine: Widget, draft: Widget): ChangeItem[] =>
  optionsItems(pristine, draft).filter((item) => item.kind === 'reordered');

const optionsItems = (pristine: Widget, draft: Widget): ChangeItem[] => {
  const group = computeChangeTree(pristine, draft).find(
    (candidate: ChangeGroup) => candidate.tab === 'options',
  );

  return group ? group.items : [];
};

const editParam = (
  widget: Widget,
  name: string,
  patch: Partial<WidgetParam>,
): Widget => {
  const params = parseField<WidgetParam[]>(widget.params).map((param) =>
    param.name === name ? { ...param, ...patch } : param,
  );

  return setParams(widget, params);
};

const editCategory = (
  widget: Widget,
  label: string,
  patch: Partial<WidgetOptionsCategory>,
): Widget => {
  const categories = parseField<WidgetOptionsCategory[]>(
    widget.optionsCategories,
  ).map((category) =>
    category.label === label ? { ...category, ...patch } : category,
  );

  return setCategories(widget, categories);
};

describe('options change tree: single param mutations', () => {
  test('content edit of one option property emits a modified item', () => {
    const draft = editParam(multiFileUpload, 'required', {
      label: 'Is required',
    });
    const items = optionsItems(multiFileUpload, draft);

    expect(items.length).toBe(1);
    expect(items[0].kind).toBe('modified');
    expect(items[0].label).toBe('required');
    expect(items[0].location.fieldKey).toBe('params');
    expect(items[0].location.subKey).toBe('required');

    const labelChild = items[0].children?.find(
      (child) => child.label === 'label',
    );

    expect(labelChild?.kind).toBe('modified');
    expect(labelChild?.previous).toBe('Required');
    expect(labelChild?.next).toBe('Is required');
  });

  test('add option emits an added item', () => {
    const params = [
      ...parseField<WidgetParam[]>(multiFileUpload.params),
      { name: 'extraOption', type: 'variable' },
    ];
    const items = optionsItems(
      multiFileUpload,
      setParams(multiFileUpload, params),
    );

    expect(items.length).toBe(1);
    expect(items[0].kind).toBe('added');
    expect(items[0].label).toBe('extraOption (variable)');
  });

  test('remove option emits a removed item', () => {
    const params = parseField<WidgetParam[]>(multiFileUpload.params).filter(
      (param) => param.name !== 'disabled',
    );
    const items = optionsItems(
      multiFileUpload,
      setParams(multiFileUpload, params),
    );

    expect(items.length).toBe(1);
    expect(items[0].kind).toBe('removed');
    expect(items[0].label).toBe('disabled (toggle)');
  });

  test('rename option emits a separate added and removed item', () => {
    const draft = editParam(multiFileUpload, 'required', {
      name: 'requiredRenamed',
    });
    const items = optionsItems(multiFileUpload, draft);
    const kinds = items.map((item) => item.kind);

    expect(items.length).toBe(2);
    expect(kinds).toContain('added');
    expect(kinds).toContain('removed');
  });
});

describe('options change tree: single category mutations', () => {
  test('adding an ungrouped option to a category reads as a move into it', () => {
    const draft = editCategory(multiFileUpload, 'Validation', {
      members: [
        'required',
        'allowedFileTypes',
        'maxFiles',
        'maxFileSize',
        'disabled',
      ],
    });
    const items = optionsItems(multiFileUpload, draft);

    expect(items.length).toBe(1);
    expect(items[0].kind).toBe('moved');
    expect(items[0].label).toBe('disabled · Ungrouped → Validation');
  });

  test('removing an option from a category reads as a move to Ungrouped', () => {
    const draft = editCategory(multiFileUpload, 'Validation', {
      members: ['allowedFileTypes', 'maxFiles', 'maxFileSize'],
    });
    const items = optionsItems(multiFileUpload, draft);

    expect(items.length).toBe(1);
    expect(items[0].kind).toBe('moved');
    expect(items[0].label).toBe('required · Validation → Ungrouped');
  });

  test('category add emits an added item', () => {
    const categories = [
      ...parseField<WidgetOptionsCategory[]>(multiFileUpload.optionsCategories),
      { expanded: false, label: 'Extra', members: [] },
    ];
    const items = optionsItems(
      multiFileUpload,
      setCategories(multiFileUpload, categories),
    );

    expect(items.length).toBe(1);
    expect(items[0].kind).toBe('added');
    expect(items[0].label).toBe('category · Extra');
  });

  test('category remove emits a removed item', () => {
    const categories = parseField<WidgetOptionsCategory[]>(
      multiFileUpload.optionsCategories,
    ).filter((category) => category.label !== 'Content');
    const items = optionsItems(
      multiFileUpload,
      setCategories(multiFileUpload, categories),
    );

    expect(items.length).toBe(1);
    expect(items[0].kind).toBe('removed');
    expect(items[0].label).toBe('category · Content');
  });

  test('category rename emits a separate added and removed item', () => {
    const draft = editCategory(multiFileUpload, 'Validation', {
      label: 'ValidationRenamed',
    });
    const items = optionsItems(multiFileUpload, draft);
    const kinds = items.map((item) => item.kind);

    expect(items.length).toBe(2);
    expect(kinds).toContain('added');
    expect(kinds).toContain('removed');
  });
});

describe('options change tree: cross-container moves', () => {
  test('moving a grouped option to another category reads as one move', () => {
    const categories = parseField<WidgetOptionsCategory[]>(
      multiFileUpload.optionsCategories,
    ).map((category) => {
      if (category.label === 'Validation') {
        return {
          ...category,
          members: ['required', 'allowedFileTypes', 'maxFileSize'],
        };
      }

      if (category.label === 'Content') {
        return {
          ...category,
          members: [...(category.members ?? []), 'maxFiles'],
        };
      }

      return category;
    });
    const items = optionsItems(
      multiFileUpload,
      setCategories(multiFileUpload, categories),
    );

    expect(items.length).toBe(1);
    expect(items[0].kind).toBe('moved');
    expect(items[0].label).toBe('maxFiles · Validation → Content');
  });

  test('renaming a category does not emit per-member moves', () => {
    const draft = editCategory(multiFileUpload, 'Validation', {
      label: 'ValidationRenamed',
    });
    const moved = optionsItems(multiFileUpload, draft).filter(
      (item) => item.kind === 'moved',
    );

    expect(moved.length).toBe(0);
  });

  test('removing a category does not emit per-member moves', () => {
    const draft = setCategories(
      multiFileUpload,
      parseField<WidgetOptionsCategory[]>(
        multiFileUpload.optionsCategories,
      ).filter((category) => category.label !== 'Content'),
    );
    const moved = optionsItems(multiFileUpload, draft).filter(
      (item) => item.kind === 'moved',
    );

    expect(moved.length).toBe(0);
  });
});

describe('options change tree: duplicate and nameless identity', () => {
  test('editing both duplicates emits two items with distinct ids', () => {
    const params = parseField<WidgetParam[]>(duplicateNameWidget.params);
    params[0] = { ...params[0], label: 'FirstEdited' };
    params[1] = { ...params[1], label: 'SecondEdited' };
    const items = optionsItems(
      duplicateNameWidget,
      setParams(duplicateNameWidget, params),
    );

    expect(items.length).toBe(2);
    expect(items[0].id).not.toBe(items[1].id);
    expect(items.every((item) => item.label === 'dup')).toBe(true);
  });

  test('duplicate items carry distinct location occurrence indices for focus', () => {
    const params = parseField<WidgetParam[]>(duplicateNameWidget.params);
    params[0] = { ...params[0], label: 'FirstEdited' };
    params[1] = { ...params[1], label: 'SecondEdited' };
    const items = optionsItems(
      duplicateNameWidget,
      setParams(duplicateNameWidget, params),
    );
    const occurrences = items
      .map((item) => item.location.occurrenceIndex)
      .sort();

    expect(items.every((item) => item.location.subKey === 'dup')).toBe(true);
    expect(occurrences).toEqual([0, 1]);
  });

  test('editing only the second duplicate targets that occurrence', () => {
    const params = parseField<WidgetParam[]>(duplicateNameWidget.params);
    params[1] = { ...params[1], label: 'SecondEdited' };
    const items = optionsItems(
      duplicateNameWidget,
      setParams(duplicateNameWidget, params),
    );
    const target = items[0].revertTarget;

    expect(items.length).toBe(1);
    expect(target?.kind).toBe('array-item');

    if (target?.kind === 'array-item') {
      expect(target.occurrenceIndex).toBe(1);
    }
  });

  test('editing a nameless option emits a usable defined item key', () => {
    const params = parseField<Record<string, unknown>[]>(namelessWidget.params);
    params[1] = { ...params[1], label: 'Edited' };
    const items = optionsItems(
      namelessWidget,
      setParams(namelessWidget, params),
    );
    const target = items[0].revertTarget;

    expect(items.length).toBe(1);
    expect(items[0].kind).toBe('modified');
    expect(target?.kind).toBe('array-item');

    if (target?.kind === 'array-item') {
      expect(target.itemKey).toBe('');
      expect(target.occurrenceIndex).toBe(0);
    }
  });
});

describe('options change tree: opaque fallback labels', () => {
  test('reformatting params only (same structure) emits a formatting fallback', () => {
    const params = parseField<WidgetParam[]>(multiFileUpload.params);
    const draft = { ...multiFileUpload, params: JSON.stringify(params) };
    const items = optionsItems(multiFileUpload, draft);

    expect(items).toEqual([
      expect.objectContaining({
        id: 'params:opaque',
        kind: 'modified',
        label: 'Options (formatting)',
        revertTarget: { fieldKey: 'params', kind: 'field' },
      }),
    ]);
  });

  test('reformatting optionsCategories only (same structure) emits a formatting fallback', () => {
    const categories = parseField<WidgetOptionsCategory[]>(
      multiFileUpload.optionsCategories,
    );
    const draft = {
      ...multiFileUpload,
      optionsCategories: JSON.stringify(categories),
    };
    const items = optionsItems(multiFileUpload, draft);

    expect(items).toEqual([
      expect.objectContaining({
        id: 'optionsCategories:opaque',
        kind: 'modified',
        label: 'Options Categories (formatting)',
        revertTarget: { fieldKey: 'optionsCategories', kind: 'field' },
      }),
    ]);
  });

  test('invalid JSON on one side keeps the raw fallback label', () => {
    const draft = { ...multiFileUpload, params: '{not valid json' };
    const items = optionsItems(multiFileUpload, draft);

    expect(items).toEqual([
      expect.objectContaining({
        id: 'params:opaque',
        kind: 'modified',
        label: 'Options (raw)',
        revertTarget: { fieldKey: 'params', kind: 'field' },
      }),
    ]);
  });

  test('a genuine structural edit emits structured items, not a fallback', () => {
    const params = [
      ...parseField<WidgetParam[]>(multiFileUpload.params),
      { name: 'extraOption', type: 'variable' },
    ];
    const items = optionsItems(
      multiFileUpload,
      setParams(multiFileUpload, params),
    );

    expect(items.length).toBe(1);
    expect(items[0].kind).toBe('added');
    expect(items.some((item) => item.id === 'params:opaque')).toBe(false);
    expect(items.some((item) => item.id === 'optionsCategories:opaque')).toBe(
      false,
    );
  });
});

describe('options change tree: idempotent move round-trip', () => {
  const pristineNormalized = normalize(
    multiFileUpload.params,
    multiFileUpload.optionsCategories,
  );
  if (pristineNormalized === null) {
    throw new Error('expected pristine to normalize');
  }

  const commitMove = (widget: Widget, name: string, target: string): Widget => {
    const normalized = normalize(widget.params, widget.optionsCategories);
    if (normalized === null) {
      throw new Error('expected normalize to succeed');
    }

    const id = findOptionIdByOccurrence(normalized, name, 0);
    if (id === null) {
      throw new Error(`expected an option named ${name}`);
    }

    const pristineId = matchPristineDraft(
      pristineNormalized,
      normalized,
    ).survivors.get(id);

    const moved: NormalizedOptions = moveOption({
      id,
      normalized,
      pristineId,
      pristineNormalized,
      targetContainerId: target,
    });
    const { categoriesJson, paramsJson } = serialize(moved, {
      pristineCategoriesJson: multiFileUpload.optionsCategories,
      pristineParamsJson: multiFileUpload.params,
    });

    return {
      ...widget,
      optionsCategories: categoriesJson,
      params: paramsJson,
    };
  };

  test('moving a middle member out and back emits no change entries', () => {
    const afterOut = commitMove(
      multiFileUpload,
      'maxFiles',
      UNGROUPED_CONTAINER_ID,
    );
    const afterBack = commitMove(afterOut, 'maxFiles', 'cat-0');

    const totalChanges = computeChangeTree(multiFileUpload, afterBack).reduce(
      (sum, group) => sum + group.count,
      0,
    );

    expect(optionsItems(multiFileUpload, afterBack).length).toBe(0);
    expect(totalChanges).toBe(0);
  });
});

describe('computeOrderMovers identifies minimal movers', () => {
  test('a single-element splice reports exactly one mover', () => {
    const movers = computeOrderMovers(
      ['a', 'b', 'c', 'd'],
      ['d', 'a', 'b', 'c'],
    );

    expect(movers.length).toBe(1);
    expect(movers[0].key).toBe('d');
    expect(movers[0].previousPosition).toBe(4);
    expect(movers[0].nextPosition).toBe(1);
  });

  test('an unchanged order reports no movers', () => {
    expect(computeOrderMovers(['a', 'b', 'c'], ['a', 'b', 'c']).length).toBe(0);
  });
});

describe('options change tree: reorder detection', () => {
  test('reordering a category member emits one reordered entry with every displaced member', () => {
    const draft = reorderCategoryMembers(multiFileUpload, 'Validation', [
      'maxFiles',
      'required',
      'allowedFileTypes',
      'maxFileSize',
    ]);
    const reordered = reorderedItems(multiFileUpload, draft);

    expect(reordered.length).toBe(1);
    expect(reordered[0].label).toBe('category · Validation · reordered');
    expect(reordered[0].location.fieldKey).toBe('optionsCategories');

    const movers = reordered[0].children ?? [];

    expect(movers.map((mover) => mover.label)).toEqual([
      'maxFiles',
      'required',
      'allowedFileTypes',
    ]);
    expect(movers.every((mover) => mover.revertTarget !== undefined)).toBe(
      true,
    );
    expect(
      movers.find((mover) => mover.label === 'maxFileSize'),
    ).toBeUndefined();

    const maxFiles = movers.find((mover) => mover.label === 'maxFiles');

    expect(maxFiles?.previous).toBe('3');
    expect(maxFiles?.next).toBe('1');
  });

  test('reordering the ungrouped params emits one params reordered entry with every displaced item', () => {
    const draft = commitUngroupedReorder(interleavedWidget, 'ungroupedC', 0);
    const reordered = reorderedItems(interleavedWidget, draft);

    expect(reordered.length).toBe(1);
    expect(reordered[0].label).toBe('Ungrouped · reordered');
    expect(reordered[0].location.fieldKey).toBe('params');

    const movers = reordered[0].children ?? [];

    expect(movers.map((mover) => mover.label).sort()).toEqual([
      'ungroupedA',
      'ungroupedB',
      'ungroupedC',
    ]);
    expect(movers.every((mover) => mover.revertTarget !== undefined)).toBe(
      true,
    );
  });

  test('reordering the category list emits one reordered entry with every displaced category', () => {
    const draft = setCategories(
      multiFileUpload,
      parseField<WidgetOptionsCategory[]>(
        multiFileUpload.optionsCategories,
      ).reverse(),
    );
    const reordered = reorderedItems(multiFileUpload, draft);

    expect(reordered.length).toBe(1);
    expect(reordered[0].label).toBe('Categories · reordered');
    expect(reordered[0].location.fieldKey).toBe('optionsCategories');

    const movers = reordered[0].children ?? [];

    expect(movers.length).toBe(2);
    expect(movers.every((mover) => mover.revertTarget !== undefined)).toBe(
      true,
    );
  });

  test('a pure cross-container move emits no reordered entries', () => {
    const categories = parseField<WidgetOptionsCategory[]>(
      multiFileUpload.optionsCategories,
    ).map((category) => {
      if (category.label === 'Validation') {
        return {
          ...category,
          members: ['required', 'allowedFileTypes', 'maxFileSize'],
        };
      }

      if (category.label === 'Content') {
        return {
          ...category,
          members: [...(category.members ?? []), 'maxFiles'],
        };
      }

      return category;
    });
    const draft = setCategories(multiFileUpload, categories);

    expect(reorderedItems(multiFileUpload, draft).length).toBe(0);
  });

  test('a composed drop into ungrouped emits a move and a reorder covering every displaced item', () => {
    const normalized = normalize(
      multiFileUpload.params,
      multiFileUpload.optionsCategories,
    );
    if (normalized === null) throw new Error('expected normalize to succeed');

    const id = findOptionIdByOccurrence(normalized, 'maxFiles', 0);
    if (id === null) throw new Error('expected maxFiles');

    const moved = moveOption({
      id,
      normalized,
      targetContainerId: UNGROUPED_CONTAINER_ID,
    });
    const dropped = reorderOptionInContainer({
      id,
      normalized: moved,
      targetIndex: 0,
    });
    const { categoriesJson, paramsJson } = serialize(dropped, {
      pristineCategoriesJson: multiFileUpload.optionsCategories,
      pristineParamsJson: multiFileUpload.params,
    });
    const draft = {
      ...multiFileUpload,
      optionsCategories: categoriesJson,
      params: paramsJson,
    };

    const items = optionsItems(multiFileUpload, draft);
    const kinds = items.map((item) => item.kind).sort();

    expect(items.length).toBe(2);
    expect(kinds).toEqual(['moved', 'reordered']);

    const reordered = items.find((item) => item.kind === 'reordered');
    const movers = reordered?.children ?? [];

    expect(reordered?.label).toBe('Ungrouped · reordered');
    expect(movers.map((mover) => mover.label)).toContain('maxFiles');
    expect(movers.every((mover) => mover.revertTarget !== undefined)).toBe(
      true,
    );
  });

  test('adding an ungrouped option in the middle does not emit a reorder', () => {
    const params = parseField<WidgetParam[]>(interleavedWidget.params);
    const draft = setParams(interleavedWidget, [
      params[0],
      { name: 'inserted', type: 'variable' },
      ...params.slice(1),
    ]);

    expect(reorderedItems(interleavedWidget, draft).length).toBe(0);
  });

  test('a draft category literally named "Ungrouped" has no pristine counterpart and emits no member reorder', () => {
    const categories = parseField<WidgetOptionsCategory[]>(
      multiFileUpload.optionsCategories,
    );
    const draft = setCategories(multiFileUpload, [
      ...categories,
      { label: 'Ungrouped', members: ['label', 'value'] },
    ]);

    const items = optionsItems(multiFileUpload, draft);

    expect(
      items.some(
        (item) =>
          item.kind === 'reordered' && item.location.subKey === 'Ungrouped',
      ),
    ).toBe(false);
    expect(
      items.some(
        (item) => item.kind === 'added' && item.location.subKey === 'Ungrouped',
      ),
    ).toBe(true);
  });
});

describe('code change tree: dependencies array family', () => {
  const withDependencies = (dependencies: unknown): Widget => ({
    ...multiFileUpload,
    dependencies: JSON.stringify(dependencies),
  });

  test('an added dependency emits an added item with an array-item revert target', () => {
    const dependency: DependencySpec = { label: 'Lodash', package: 'lodash' };
    const pristine = withDependencies([]);
    const draft = withDependencies([dependency]);
    const items = codeGroupItems(pristine, draft);

    expect(items).toEqual([
      expect.objectContaining({
        id: 'dependencies:lodash:add',
        kind: 'added',
        label: 'lodash',
        location: { fieldKey: 'dependencies', subKey: 'lodash', tab: 'code' },
        revertTarget: {
          fieldKey: 'dependencies',
          itemKey: 'lodash',
          kind: 'array-item',
          occurrenceIndex: 0,
        },
      }),
    ]);
  });

  test('a removed dependency emits a removed item with an array-item revert target', () => {
    const dependency: DependencySpec = { label: 'Lodash', package: 'lodash' };
    const pristine = withDependencies([dependency]);
    const draft = withDependencies([]);
    const items = codeGroupItems(pristine, draft);

    expect(items).toEqual([
      expect.objectContaining({
        id: 'dependencies:lodash:remove',
        kind: 'removed',
        label: 'lodash',
        location: { fieldKey: 'dependencies', subKey: 'lodash', tab: 'code' },
        revertTarget: {
          fieldKey: 'dependencies',
          itemKey: 'lodash',
          kind: 'array-item',
          occurrenceIndex: 0,
        },
      }),
    ]);
  });

  test('a non-array dependencies value on one side emits a single opaque raw item', () => {
    const pristine = withDependencies([]);
    const draft = { ...pristine, dependencies: '{"not":"an array"}' };
    const items = codeGroupItems(pristine, draft);

    expect(items).toEqual([
      expect.objectContaining({
        id: 'dependencies:opaque',
        kind: 'modified',
        label: 'Dependencies (raw)',
        revertTarget: { fieldKey: 'dependencies', kind: 'field' },
      }),
    ]);
  });
});

describe('data change tree: pagevariables record family', () => {
  const withPageVariables = (pagevariables: unknown): Widget => ({
    ...multiFileUpload,
    pagevariables: JSON.stringify(pagevariables),
  });

  test('adding a key emits an added record-key item', () => {
    const pristine = withPageVariables({});
    const draft = withPageVariables({ myVar: 'value' });
    const items = dataGroupItems(pristine, draft);

    expect(items).toEqual([
      expect.objectContaining({
        id: 'pagevariables:myVar:add',
        kind: 'added',
        label: 'myVar',
        revertTarget: {
          fieldKey: 'pagevariables',
          kind: 'record-key',
          recordKey: 'myVar',
        },
      }),
    ]);
  });

  test('removing a key emits a removed record-key item', () => {
    const pristine = withPageVariables({ myVar: 'value' });
    const draft = withPageVariables({});
    const items = dataGroupItems(pristine, draft);

    expect(items).toEqual([
      expect.objectContaining({
        id: 'pagevariables:myVar:remove',
        kind: 'removed',
        label: 'myVar',
        revertTarget: {
          fieldKey: 'pagevariables',
          kind: 'record-key',
          recordKey: 'myVar',
        },
      }),
    ]);
  });

  test('changing a scalar value emits a modified record-key item', () => {
    const pristine = withPageVariables({ myVar: 'first' });
    const draft = withPageVariables({ myVar: 'second' });
    const items = dataGroupItems(pristine, draft);

    expect(items).toEqual([
      expect.objectContaining({
        id: 'pagevariables:myVar:modify',
        kind: 'modified',
        label: 'myVar',
        next: 'second',
        previous: 'first',
        revertTarget: {
          fieldKey: 'pagevariables',
          kind: 'record-key',
          recordKey: 'myVar',
        },
      }),
    ]);
  });

  test('changing one nested property of an object-valued key emits a record-key parent with a record-key-property child', () => {
    const pristine = withPageVariables({
      objVar: { default: 'foo', kind: 'string' },
    });
    const draft = withPageVariables({
      objVar: { default: 'bar', kind: 'string' },
    });
    const items = dataGroupItems(pristine, draft);

    expect(items.length).toBe(1);
    expect(items[0]).toEqual(
      expect.objectContaining({
        id: 'pagevariables:objVar:modify',
        kind: 'modified',
        label: 'objVar',
        revertTarget: {
          fieldKey: 'pagevariables',
          kind: 'record-key',
          recordKey: 'objVar',
        },
      }),
    );
    expect(items[0].children).toEqual([
      expect.objectContaining({
        id: 'pagevariables:objVar:default',
        kind: 'modified',
        label: 'default',
        next: 'bar',
        previous: 'foo',
        revertTarget: {
          fieldKey: 'pagevariables',
          kind: 'record-key-property',
          propertyKey: 'default',
          recordKey: 'objVar',
        },
      }),
    ]);
  });

  test('unparseable pagevariables on one side emits an opaque raw item', () => {
    const pristine = withPageVariables({});
    const draft = { ...pristine, pagevariables: 'not-json' };
    const items = dataGroupItems(pristine, draft);

    expect(items).toEqual([
      expect.objectContaining({
        id: 'pagevariables:opaque',
        kind: 'modified',
        label: 'Page Variables (raw)',
        revertTarget: { fieldKey: 'pagevariables', kind: 'field' },
      }),
    ]);
  });
});

describe('data change tree: triggers array family', () => {
  const withTriggers = (triggers: unknown): Widget => ({
    ...multiFileUpload,
    triggers: JSON.stringify(triggers),
  });

  test('a removed trigger emits a removed item with an array-item revert target', () => {
    const pristine = withTriggers(['onLoad', 'onSave']);
    const draft = withTriggers(['onLoad']);
    const items = dataGroupItems(pristine, draft);

    expect(items).toEqual([
      expect.objectContaining({
        id: 'triggers:onSave:remove',
        kind: 'removed',
        label: 'onSave',
        location: { fieldKey: 'triggers', subKey: 'onSave', tab: 'data' },
        revertTarget: {
          fieldKey: 'triggers',
          itemKey: 'onSave',
          kind: 'array-item',
          occurrenceIndex: 0,
        },
      }),
    ]);
  });

  test('a non-array triggers value on one side emits a single opaque field item', () => {
    const pristine = withTriggers([]);
    const draft = { ...pristine, triggers: '{"not":"an array"}' };
    const items = dataGroupItems(pristine, draft);

    expect(items).toEqual([
      expect.objectContaining({
        id: 'triggers:modify',
        kind: 'modified',
        label: 'Triggers',
        revertTarget: { fieldKey: 'triggers', kind: 'field' },
      }),
    ]);
  });
});

describe('code change tree: catch-all for untracked field shapes', () => {
  test('a draft differing only in an untracked field emits a synthetic Other changes item', () => {
    const draft = { ...multiFileUpload, name: 'RenamedWidget' };
    const groups = computeChangeTree(multiFileUpload, draft);
    const codeGroup = groups.find((group) => group.tab === 'code');

    expect(codeGroup?.items).toEqual([
      expect.objectContaining({
        id: 'other',
        kind: 'modified',
        label: 'Other changes',
        location: { fieldKey: 'other', tab: 'code' },
      }),
    ]);
    expect(
      groups.every((group) => group === codeGroup || group.count === 0),
    ).toBe(true);
  });
});

describe('buildCategoryItems: direct unit coverage', () => {
  test('returns an empty array when either side fails to parse as JSON', () => {
    const draft = { ...multiFileUpload, optionsCategories: 'not-json' };

    expect(buildCategoryItems(multiFileUpload, draft)).toEqual([]);
    expect(buildCategoryItems(draft, multiFileUpload)).toEqual([]);
  });

  test('returns structured category items when both sides parse', () => {
    const categories = parseField<WidgetOptionsCategory[]>(
      multiFileUpload.optionsCategories,
    );
    const draft = {
      ...multiFileUpload,
      optionsCategories: JSON.stringify([
        ...categories,
        { label: 'Extra', members: [] },
      ]),
    };

    const items = buildCategoryItems(multiFileUpload, draft);

    expect(items).toEqual([
      expect.objectContaining({
        id: 'optionsCategories:Extra:add',
        kind: 'added',
      }),
    ]);
  });
});
