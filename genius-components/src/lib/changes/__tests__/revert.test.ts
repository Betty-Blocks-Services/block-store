import { describe, expect, test } from 'bun:test';

import {
  computeChangeTree,
  computeRevertedFieldValue,
  type ChangeGroup,
  type ChangeItem,
  type RevertTarget,
} from '@/lib/changes';
import type { Widget, WidgetOptionsCategory, WidgetParam } from '@/shared';
import {
  addOption,
  findOptionIdByOccurrence,
  moveOption,
  normalize,
  reorderOptionInContainer,
  serialize,
  UNGROUPED_CONTAINER_ID,
  updateOptionContent,
  type NormalizedOptions,
} from '@/lib/options/normalizedOptions';
import {
  parseField,
  serializeField,
  setCategories,
  setParams,
} from '../fieldCodec';
import {
  duplicateNameWidget,
  interleavedWidget,
  multiFileUpload,
  namelessWidget,
} from '../fixtures';

const optionId = (widget: Widget, name: string): string => {
  const normalized = normalize(widget.params, widget.optionsCategories);
  if (normalized === null) throw new Error('expected normalize to succeed');

  const id = findOptionIdByOccurrence(normalized, name, 0);
  if (id === null) throw new Error(`expected an option named ${name}`);

  return id;
};

const commitOps = (
  widget: Widget,
  transform: (normalized: NormalizedOptions) => NormalizedOptions,
): Widget => {
  const normalized = normalize(widget.params, widget.optionsCategories);
  if (normalized === null) throw new Error('expected normalize to succeed');

  const { categoriesJson, paramsJson } = serialize(transform(normalized), {
    pristineCategoriesJson: widget.optionsCategories,
    pristineParamsJson: widget.params,
  });

  return { ...widget, optionsCategories: categoriesJson, params: paramsJson };
};

const optionsItems = (pristine: Widget, draft: Widget): ChangeItem[] => {
  const group = computeChangeTree(pristine, draft).find(
    (candidate: ChangeGroup) => candidate.tab === 'options',
  );

  return group ? group.items : [];
};

const requireTarget = (target: RevertTarget | undefined): RevertTarget => {
  if (!target) throw new Error('expected a revert target');

  return target;
};

const applyRevert = (
  pristine: Widget,
  draft: Widget,
  target: RevertTarget,
): Widget => {
  const value = computeRevertedFieldValue(pristine, draft, target);
  if (value === undefined) return draft;

  return { ...draft, [target.fieldKey]: value };
};

const expectPristine = (restored: Widget, pristine: Widget): void => {
  expect(restored.params).toBe(pristine.params);
  expect(restored.optionsCategories).toBe(pristine.optionsCategories);
};

const revertItemTargets = (
  pristine: Widget,
  draft: Widget,
  items: ChangeItem[],
): Widget =>
  items.reduce(
    (current, item) =>
      item.revertTarget
        ? applyRevert(pristine, current, item.revertTarget)
        : current,
    draft,
  );

describe('revert restores byte-equal pristine: single param mutations', () => {
  test('content edit reverts byte-equal via the item target', () => {
    const draft = setParams(
      multiFileUpload,
      parseField<WidgetParam[]>(multiFileUpload.params).map((param) =>
        param.name === 'required' ? { ...param, label: 'Is required' } : param,
      ),
    );
    const items = optionsItems(multiFileUpload, draft);

    expectPristine(
      applyRevert(multiFileUpload, draft, requireTarget(items[0].revertTarget)),
      multiFileUpload,
    );
  });

  test('content edit reverts byte-equal via the property child target', () => {
    const draft = setParams(
      multiFileUpload,
      parseField<WidgetParam[]>(multiFileUpload.params).map((param) =>
        param.name === 'required' ? { ...param, label: 'Is required' } : param,
      ),
    );
    const child = optionsItems(multiFileUpload, draft)[0].children?.find(
      (candidate) => candidate.label === 'label',
    );

    expectPristine(
      applyRevert(multiFileUpload, draft, requireTarget(child?.revertTarget)),
      multiFileUpload,
    );
  });

  test('add option reverts byte-equal', () => {
    const draft = setParams(multiFileUpload, [
      ...parseField<WidgetParam[]>(multiFileUpload.params),
      { name: 'extraOption', type: 'variable' },
    ]);
    const items = optionsItems(multiFileUpload, draft);

    expectPristine(
      revertItemTargets(multiFileUpload, draft, items),
      multiFileUpload,
    );
  });

  test('remove option reverts byte-equal', () => {
    const draft = setParams(
      multiFileUpload,
      parseField<WidgetParam[]>(multiFileUpload.params).filter(
        (param) => param.name !== 'disabled',
      ),
    );
    const items = optionsItems(multiFileUpload, draft);

    expectPristine(
      revertItemTargets(multiFileUpload, draft, items),
      multiFileUpload,
    );
  });

  test('rename option reverts byte-equal when both emitted targets are reverted', () => {
    const draft = setParams(
      multiFileUpload,
      parseField<WidgetParam[]>(multiFileUpload.params).map((param) =>
        param.name === 'required'
          ? { ...param, name: 'requiredRenamed' }
          : param,
      ),
    );
    const items = optionsItems(multiFileUpload, draft);

    expectPristine(
      revertItemTargets(multiFileUpload, draft, items),
      multiFileUpload,
    );
  });
});

describe('revert restores byte-equal pristine: single category mutations', () => {
  const editCategory = (
    label: string,
    patch: Partial<WidgetOptionsCategory>,
  ): Widget =>
    setCategories(
      multiFileUpload,
      parseField<WidgetOptionsCategory[]>(
        multiFileUpload.optionsCategories,
      ).map((category) =>
        category.label === label ? { ...category, ...patch } : category,
      ),
    );

  test('a move into a category reverts byte-equal via the move target', () => {
    const draft = editCategory('Validation', {
      members: [
        'required',
        'allowedFileTypes',
        'maxFiles',
        'maxFileSize',
        'disabled',
      ],
    });
    const move = optionsItems(multiFileUpload, draft)[0];

    expect(move.kind).toBe('moved');
    expectPristine(
      applyRevert(multiFileUpload, draft, requireTarget(move.revertTarget)),
      multiFileUpload,
    );
  });

  test('a move out of a category reverts byte-equal via the move target', () => {
    const draft = editCategory('Validation', {
      members: ['allowedFileTypes', 'maxFiles', 'maxFileSize'],
    });
    const move = optionsItems(multiFileUpload, draft)[0];

    expect(move.kind).toBe('moved');
    expectPristine(
      applyRevert(multiFileUpload, draft, requireTarget(move.revertTarget)),
      multiFileUpload,
    );
  });

  test('category add reverts byte-equal', () => {
    const draft = setCategories(multiFileUpload, [
      ...parseField<WidgetOptionsCategory[]>(multiFileUpload.optionsCategories),
      { expanded: false, label: 'Extra', members: [] },
    ]);
    const items = optionsItems(multiFileUpload, draft);

    expectPristine(
      revertItemTargets(multiFileUpload, draft, items),
      multiFileUpload,
    );
  });

  test('category remove reverts byte-equal', () => {
    const draft = setCategories(
      multiFileUpload,
      parseField<WidgetOptionsCategory[]>(
        multiFileUpload.optionsCategories,
      ).filter((category) => category.label !== 'Content'),
    );
    const items = optionsItems(multiFileUpload, draft);

    expectPristine(
      revertItemTargets(multiFileUpload, draft, items),
      multiFileUpload,
    );
  });

  test('category rename reverts byte-equal when both emitted targets are reverted', () => {
    const draft = editCategory('Validation', { label: 'ValidationRenamed' });
    const items = optionsItems(multiFileUpload, draft);

    expectPristine(
      revertItemTargets(multiFileUpload, draft, items),
      multiFileUpload,
    );
  });
});

describe('revert preserves interleaved param order (canonicalization boundary)', () => {
  test('editing a grouped param on a real interleaved widget reverts byte-equal', () => {
    const draft = setParams(
      multiFileUpload,
      parseField<WidgetParam[]>(multiFileUpload.params).map((param) =>
        param.name === 'maxFiles' ? { ...param, default: '5' } : param,
      ),
    );
    const items = optionsItems(multiFileUpload, draft);

    expectPristine(
      revertItemTargets(multiFileUpload, draft, items),
      multiFileUpload,
    );
  });

  test('removing an ungrouped param between grouped params reverts byte-equal', () => {
    const draft = setParams(
      interleavedWidget,
      parseField<WidgetParam[]>(interleavedWidget.params).filter(
        (param) => param.name !== 'ungroupedB',
      ),
    );
    const items = optionsItems(interleavedWidget, draft);

    expectPristine(
      revertItemTargets(interleavedWidget, draft, items),
      interleavedWidget,
    );
  });
});

describe('occurrence-aware revert of duplicate option names', () => {
  const editSecondDuplicate = (): Widget => {
    const params = parseField<WidgetParam[]>(duplicateNameWidget.params);
    params[1] = { ...params[1], label: 'SecondEdited' };

    return setParams(duplicateNameWidget, params);
  };

  test('the emitted target records the second occurrence', () => {
    const draft = editSecondDuplicate();
    const target = requireTarget(
      optionsItems(duplicateNameWidget, draft)[0].revertTarget,
    );

    expect(target.kind).toBe('array-item');

    if (target.kind === 'array-item') {
      expect(target.occurrenceIndex).toBe(1);
    }
  });

  test('reverting the occurrence-aware target restores pristine byte-equal', () => {
    const draft = editSecondDuplicate();
    const items = optionsItems(duplicateNameWidget, draft);

    expectPristine(
      applyRevert(
        duplicateNameWidget,
        draft,
        requireTarget(items[0].revertTarget),
      ),
      duplicateNameWidget,
    );
  });

  test('editing the first duplicate reverts the right occurrence', () => {
    const params = parseField<WidgetParam[]>(duplicateNameWidget.params);
    params[0] = { ...params[0], label: 'FirstEdited' };
    const draft = setParams(duplicateNameWidget, params);
    const items = optionsItems(duplicateNameWidget, draft);
    const target = requireTarget(items[0].revertTarget);

    if (target.kind === 'array-item') {
      expect(target.occurrenceIndex).toBe(0);
    }

    expectPristine(
      applyRevert(duplicateNameWidget, draft, target),
      duplicateNameWidget,
    );
  });
});

describe('revert restores byte-equal pristine: grouped-to-grouped move', () => {
  test('moving a grouped option to another category reverts byte-equal', () => {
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
    const move = optionsItems(multiFileUpload, draft)[0];

    expect(move.kind).toBe('moved');
    expectPristine(
      applyRevert(multiFileUpload, draft, requireTarget(move.revertTarget)),
      multiFileUpload,
    );
  });
});

describe('a nameless option reverts byte-equal', () => {
  const editNameless = (): Widget => {
    const params = parseField<Record<string, unknown>[]>(namelessWidget.params);
    params[1] = { ...params[1], label: 'Edited' };

    return setParams(namelessWidget, params);
  };

  test('the emitted item carries a defined empty item key', () => {
    const draft = editNameless();
    const items = optionsItems(namelessWidget, draft);
    const target = requireTarget(items[0].revertTarget);

    expect(items.length).toBe(1);
    expect(items[0].kind).toBe('modified');
    expect(target.kind).toBe('array-item');

    if (target.kind === 'array-item') {
      expect(target.itemKey).toBe('');
      expect(target.occurrenceIndex).toBe(0);
    }
  });

  test('reverting the item target restores pristine', () => {
    const draft = editNameless();
    const items = optionsItems(namelessWidget, draft);

    expectPristine(
      applyRevert(namelessWidget, draft, requireTarget(items[0].revertTarget)),
      namelessWidget,
    );
  });

  test('reverting the property child target restores pristine', () => {
    const draft = editNameless();
    const child = optionsItems(namelessWidget, draft)[0].children?.[0];
    const value = computeRevertedFieldValue(
      namelessWidget,
      draft,
      requireTarget(child?.revertTarget),
    );

    expect(value).toBe(namelessWidget.params);
  });
});

describe('revert restores byte-equal pristine: reorder gestures', () => {
  test('a category member reorder reverts byte-equal (survivors resequenced to pristine order)', () => {
    const draft = setCategories(
      multiFileUpload,
      parseField<WidgetOptionsCategory[]>(
        multiFileUpload.optionsCategories,
      ).map((category) =>
        category.label === 'Validation'
          ? {
              ...category,
              members: [
                'maxFiles',
                'required',
                'allowedFileTypes',
                'maxFileSize',
              ],
            }
          : category,
      ),
    );
    const items = optionsItems(multiFileUpload, draft);

    expect(items.every((item) => item.kind === 'reordered')).toBe(true);
    expectPristine(
      revertItemTargets(multiFileUpload, draft, items),
      multiFileUpload,
    );
  });

  test('reverting a members reorder with an added member keeps the added member in its slot while survivors resequence to pristine order', () => {
    const pristineN = normalize(
      multiFileUpload.params,
      multiFileUpload.optionsCategories,
    );
    if (pristineN === null) throw new Error('expected normalize to succeed');

    const withAdded = addOption({
      containerId: 'cat-0',
      normalized: pristineN,
      option: { name: 'insertedMember', type: 'variable' },
    });
    const maxFilesId = findOptionIdByOccurrence(withAdded, 'maxFiles', 0);
    if (maxFilesId === null) throw new Error('expected maxFiles');

    const reordered = reorderOptionInContainer({
      id: maxFilesId,
      normalized: withAdded,
      targetIndex: 0,
    });
    const { categoriesJson, paramsJson } = serialize(reordered, {
      pristineCategoriesJson: multiFileUpload.optionsCategories,
      pristineParamsJson: multiFileUpload.params,
    });
    const draft = {
      ...multiFileUpload,
      optionsCategories: categoriesJson,
      params: paramsJson,
    };

    const reorderItem = optionsItems(multiFileUpload, draft).find(
      (item) =>
        item.kind === 'reordered' && item.location.subKey === 'Validation',
    );
    const reverted = applyRevert(
      multiFileUpload,
      draft,
      requireTarget(reorderItem?.revertTarget),
    );
    const members = parseField<WidgetOptionsCategory[]>(
      reverted.optionsCategories,
    ).find((category) => category.label === 'Validation')?.members;

    expect(members).toEqual([
      'required',
      'allowedFileTypes',
      'maxFiles',
      'maxFileSize',
      'insertedMember',
    ]);
  });

  test('an ungrouped params reorder reverts byte-equal (params field only)', () => {
    const draft = commitOps(interleavedWidget, (normalized) =>
      reorderOptionInContainer({
        id: optionId(interleavedWidget, 'ungroupedC'),
        normalized,
        targetIndex: 0,
      }),
    );

    expect(draft.optionsCategories).toBe(interleavedWidget.optionsCategories);
    expect(draft.params).not.toBe(interleavedWidget.params);

    const items = optionsItems(interleavedWidget, draft);

    expectPristine(
      revertItemTargets(interleavedWidget, draft, items),
      interleavedWidget,
    );
  });

  test('a category list reorder reverts byte-equal (optionsCategories field only)', () => {
    const draft = setCategories(
      multiFileUpload,
      parseField<WidgetOptionsCategory[]>(
        multiFileUpload.optionsCategories,
      ).reverse(),
    );

    expect(draft.params).toBe(multiFileUpload.params);
    expect(draft.optionsCategories).not.toBe(multiFileUpload.optionsCategories);

    const items = optionsItems(multiFileUpload, draft);

    expectPristine(
      revertItemTargets(multiFileUpload, draft, items),
      multiFileUpload,
    );
  });

  test('a composed drop into ungrouped reverts byte-equal when both rows are reverted', () => {
    const id = optionId(multiFileUpload, 'maxFiles');
    const draft = commitOps(multiFileUpload, (normalized) =>
      reorderOptionInContainer({
        id,
        normalized: moveOption({
          id,
          normalized,
          targetContainerId: UNGROUPED_CONTAINER_ID,
        }),
        targetIndex: 0,
      }),
    );
    const items = optionsItems(multiFileUpload, draft);

    expect(items.map((item) => item.kind).sort()).toEqual([
      'moved',
      'reordered',
    ]);
    expectPristine(
      revertItemTargets(multiFileUpload, draft, items),
      multiFileUpload,
    );
  });
});

describe('byte-fidelity combos: reorder plus other gestures', () => {
  test('reorder plus edit reverts byte-equal', () => {
    const draft = commitOps(multiFileUpload, (normalized) => {
      const reordered = reorderOptionInContainer({
        id: optionId(multiFileUpload, 'maxFiles'),
        normalized,
        targetIndex: 0,
      });

      return updateOptionContent({
        id: optionId(multiFileUpload, 'required'),
        normalized: reordered,
        option: {
          ...(reordered.optionsById.get(
            optionId(multiFileUpload, 'required'),
          ) ?? {}),
          label: 'Is required',
        },
      });
    });
    const items = optionsItems(multiFileUpload, draft);

    expectPristine(
      revertItemTargets(multiFileUpload, draft, items),
      multiFileUpload,
    );
  });

  test('reorder plus move reverts byte-equal', () => {
    const draft = commitOps(multiFileUpload, (normalized) => {
      const reordered = reorderOptionInContainer({
        id: optionId(multiFileUpload, 'maxFiles'),
        normalized,
        targetIndex: 0,
      });

      return moveOption({
        id: optionId(multiFileUpload, 'disabled'),
        normalized: reordered,
        targetContainerId: 'cat-0',
      });
    });
    const items = optionsItems(multiFileUpload, draft);

    expectPristine(
      revertItemTargets(multiFileUpload, draft, items),
      multiFileUpload,
    );
  });

  test('reverting an ungrouped reorder keeps added options in their slot and resequences survivors to pristine order', () => {
    const draft = commitOps(interleavedWidget, (normalized) =>
      reorderOptionInContainer({
        id: optionId(interleavedWidget, 'ungroupedC'),
        normalized: addOption({
          containerId: UNGROUPED_CONTAINER_ID,
          normalized,
          option: { name: 'inserted', type: 'variable' },
        }),
        targetIndex: 0,
      }),
    );
    const reorder = optionsItems(interleavedWidget, draft).find(
      (item) => item.kind === 'reordered',
    );
    const reverted = applyRevert(
      interleavedWidget,
      draft,
      requireTarget(reorder?.revertTarget),
    );
    const names = parseField<WidgetParam[]>(reverted.params).map(
      (param) => param.name,
    );

    expect(names).toEqual([
      'ungroupedA',
      'groupedX',
      'ungroupedB',
      'groupedY',
      'ungroupedC',
      'inserted',
    ]);
  });

  test('reorder plus move plus edit reverts byte-equal', () => {
    const draft = commitOps(multiFileUpload, (normalized) => {
      const reordered = reorderOptionInContainer({
        id: optionId(multiFileUpload, 'maxFiles'),
        normalized,
        targetIndex: 0,
      });
      const moved = moveOption({
        id: optionId(multiFileUpload, 'disabled'),
        normalized: reordered,
        targetContainerId: 'cat-0',
      });
      const editId = optionId(multiFileUpload, 'label');

      return updateOptionContent({
        id: editId,
        normalized: moved,
        option: { ...(moved.optionsById.get(editId) ?? {}), default: 'Upload' },
      });
    });
    const items = optionsItems(multiFileUpload, draft);

    expectPristine(
      revertItemTargets(multiFileUpload, draft, items),
      multiFileUpload,
    );
  });
});

describe('revert: array-item on a primitive-element array (getItemKey fallback)', () => {
  test('reverting by position does not throw when items are primitives, not records', () => {
    const pristine = {
      ...multiFileUpload,
      dependencies: serializeField(['a', 'b', 'c']),
    };
    const draft = {
      ...multiFileUpload,
      dependencies: serializeField(['a', 'x', 'c']),
    };
    const target: RevertTarget = {
      fieldKey: 'dependencies',
      itemKey: '',
      kind: 'array-item',
      occurrenceIndex: 1,
    };

    const value = computeRevertedFieldValue(pristine, draft, target);

    expect(value ? JSON.parse(value) : null).toEqual(['a', 'b', 'c']);
  });
});

describe('revert: optionsCategories property edit via array-item-property (restoreKeyOrder)', () => {
  const categoryWidget = (categories: WidgetOptionsCategory[]): Widget =>
    setCategories(multiFileUpload, categories);

  test('reverting a changed property restores its pristine value in pristine key order', () => {
    const pristineCategories: WidgetOptionsCategory[] = [
      { expanded: false, label: 'Validation', members: ['required'] },
    ];
    const pristine = categoryWidget(pristineCategories);
    const draft = categoryWidget([
      { expanded: true, label: 'Validation', members: ['required'] },
    ]);
    const target: RevertTarget = {
      fieldKey: 'optionsCategories',
      itemKey: 'Validation',
      kind: 'array-item-property',
      occurrenceIndex: 0,
      propertyKey: 'expanded',
    };

    const value = computeRevertedFieldValue(pristine, draft, target);

    expect(value ? JSON.parse(value) : null).toEqual(pristineCategories);
  });

  test('reverting a property absent from the pristine item appends and then drops it in restored key order', () => {
    const pristineCategories: WidgetOptionsCategory[] = [
      { label: 'Validation', members: ['required'] },
    ];
    const pristine = categoryWidget(pristineCategories);
    const draft = categoryWidget([
      { expanded: true, label: 'Validation', members: ['required'] },
    ]);
    const target: RevertTarget = {
      fieldKey: 'optionsCategories',
      itemKey: 'Validation',
      kind: 'array-item-property',
      occurrenceIndex: 0,
      propertyKey: 'expanded',
    };

    const value = computeRevertedFieldValue(pristine, draft, target);
    const restored = value ? JSON.parse(value)[0] : undefined;

    expect(restored).toEqual({ label: 'Validation', members: ['required'] });
    expect(Object.keys(restored ?? {})).toEqual(['label', 'members']);
  });

  test('reverting a property of an item no longer present in the draft is a no-op', () => {
    const pristine = categoryWidget([
      { expanded: false, label: 'Validation', members: ['required'] },
    ]);
    const draft = categoryWidget([]);
    const target: RevertTarget = {
      fieldKey: 'optionsCategories',
      itemKey: 'Validation',
      kind: 'array-item-property',
      occurrenceIndex: 0,
      propertyKey: 'expanded',
    };

    expect(computeRevertedFieldValue(pristine, draft, target)).toBeUndefined();
  });
});

describe('revert: pagevariables record-key', () => {
  const withPageVariables = (pagevariables: unknown): Widget => ({
    ...multiFileUpload,
    pagevariables: serializeField(pagevariables),
  });

  test('reverting a modified key restores its pristine value', () => {
    const pristine = withPageVariables({ myVar: 'first' });
    const draft = withPageVariables({ myVar: 'second' });
    const target: RevertTarget = {
      fieldKey: 'pagevariables',
      kind: 'record-key',
      recordKey: 'myVar',
    };

    const value = computeRevertedFieldValue(pristine, draft, target);

    expect(value ? JSON.parse(value) : null).toEqual({ myVar: 'first' });
  });

  test('reverting an added key deletes it', () => {
    const pristine = withPageVariables({});
    const draft = withPageVariables({ myVar: 'new' });
    const target: RevertTarget = {
      fieldKey: 'pagevariables',
      kind: 'record-key',
      recordKey: 'myVar',
    };

    const value = computeRevertedFieldValue(pristine, draft, target);

    expect(value ? JSON.parse(value) : null).toEqual({});
  });
});

describe('revert: pagevariables record-key-property', () => {
  const withPageVariables = (pagevariables: unknown): Widget => ({
    ...multiFileUpload,
    pagevariables: serializeField(pagevariables),
  });

  test('reverting a nested property restores only that property', () => {
    const pristine = withPageVariables({
      objVar: { default: 'foo', kind: 'string' },
    });
    const draft = withPageVariables({
      objVar: { default: 'bar', kind: 'number' },
    });
    const target: RevertTarget = {
      fieldKey: 'pagevariables',
      kind: 'record-key-property',
      propertyKey: 'default',
      recordKey: 'objVar',
    };

    const value = computeRevertedFieldValue(pristine, draft, target);

    expect(value ? JSON.parse(value) : null).toEqual({
      objVar: { default: 'foo', kind: 'number' },
    });
  });

  test('reverting a key missing from the pristine record is a no-op', () => {
    const pristine = withPageVariables({});
    const draft = withPageVariables({
      objVar: { default: 'bar', kind: 'string' },
    });
    const target: RevertTarget = {
      fieldKey: 'pagevariables',
      kind: 'record-key-property',
      propertyKey: 'default',
      recordKey: 'objVar',
    };

    expect(computeRevertedFieldValue(pristine, draft, target)).toBeUndefined();
  });

  test('reverting a key missing from the draft record is a no-op', () => {
    const pristine = withPageVariables({
      objVar: { default: 'foo', kind: 'string' },
    });
    const draft = withPageVariables({});
    const target: RevertTarget = {
      fieldKey: 'pagevariables',
      kind: 'record-key-property',
      propertyKey: 'default',
      recordKey: 'objVar',
    };

    expect(computeRevertedFieldValue(pristine, draft, target)).toBeUndefined();
  });
});
