import { describe, expect, test } from 'bun:test';

import type { Widget } from '@/shared';
import {
  addOption,
  getOptionMembership,
  getOptionName,
  matchPristineDraft,
  moveOption,
  normalize,
  reorderCategory,
  reorderOptionInContainer,
  removeOption,
  renameOption,
  restoreOption,
  serialize,
  swapCategory,
  swapOptionInContainer,
  UNGROUPED_CONTAINER_ID,
  UNGROUPED_LABEL,
  updateOptionContent,
  type NormalizedOptions,
  type OptionId,
  type OptionObject,
} from '../normalizedOptions';
import {
  duplicateNameWidget,
  interleavedWidget,
  multiFileUpload,
  namelessWidget,
  noCategoriesWidget,
} from '../../changes/fixtures';

const fixtures: { name: string; widget: Widget }[] = [
  { name: 'MultiFileUpload real corpus', widget: multiFileUpload },
  { name: 'no categories', widget: noCategoriesWidget },
  { name: 'interleaved ungrouped/grouped', widget: interleavedWidget },
  { name: 'duplicate option names', widget: duplicateNameWidget },
  { name: 'nameless option', widget: namelessWidget },
];

const normalizeWidget = (widget: Widget): NormalizedOptions => {
  const normalized = normalize(widget.params, widget.optionsCategories);
  if (normalized === null) {
    throw new Error('expected normalize to succeed');
  }

  return normalized;
};

const serializeAgainst = (
  normalized: NormalizedOptions,
  widget: Widget,
): { categoriesJson: string; paramsJson: string } =>
  serialize(normalized, {
    pristineCategoriesJson: widget.optionsCategories,
    pristineParamsJson: widget.params,
  });

const findId = (normalized: NormalizedOptions, name: string): OptionId => {
  const id = normalized.paramOrder.find(
    (candidate) =>
      getOptionName(normalized.optionsById.get(candidate) ?? {}) === name,
  );
  if (id === undefined) {
    throw new Error(`expected an option named ${name}`);
  }

  return id;
};

const optionAt = (normalized: NormalizedOptions, id: OptionId): OptionObject =>
  normalized.optionsById.get(id) ?? {};

const membersOf = (categoriesJson: string, index: number): string[] =>
  JSON.parse(categoriesJson)[index].members;

const ungroupedNamesInOrder = (normalized: NormalizedOptions): string[] => {
  const namedMemberIds = new Set(
    normalized.containers
      .filter((container) => !container.isUngrouped)
      .flatMap((container) => container.memberIds),
  );

  return normalized.paramOrder
    .filter((id) => !namedMemberIds.has(id))
    .map((id) => getOptionName(optionAt(normalized, id)));
};

const paramNamesInOrder = (paramsJson: string): string[] =>
  JSON.parse(paramsJson).map((option: OptionObject) => option.name ?? '');

describe('normalize: nothing is dropped and every entry is representable', () => {
  test.each(fixtures)(
    '$name maps every params entry to an id',
    ({ widget }) => {
      const normalized = normalizeWidget(widget);
      const paramsLength = JSON.parse(widget.params).length;

      expect(normalized.paramOrder.length).toBe(paramsLength);
      expect(normalized.optionsById.size).toBe(paramsLength);
    },
  );

  test('duplicate names receive distinct ids', () => {
    const normalized = normalizeWidget(duplicateNameWidget);

    expect(normalized.paramOrder.length).toBe(2);
    expect(new Set(normalized.paramOrder).size).toBe(2);
    expect(
      normalized.paramOrder.map((id) =>
        getOptionName(optionAt(normalized, id)),
      ),
    ).toEqual(['dup', 'dup']);
  });

  test('a nameless option still receives an id', () => {
    const normalized = normalizeWidget(namelessWidget);
    const namelessId = normalized.paramOrder[1];

    expect(getOptionName(optionAt(normalized, namelessId))).toBe('');
    expect(normalized.optionsById.has(namelessId)).toBe(true);
  });
});

describe('normalize: containers with synthetic trailing Ungrouped', () => {
  test('Ungrouped is always the last container', () => {
    const normalized = normalizeWidget(multiFileUpload);
    const last = normalized.containers[normalized.containers.length - 1];

    expect(last.id).toBe(UNGROUPED_CONTAINER_ID);
    expect(last.isUngrouped).toBe(true);
  });

  test('membership comes from category members lists', () => {
    const normalized = normalizeWidget(multiFileUpload);
    const validation = normalized.containers[0];

    expect(
      validation.memberIds.map((id) => getOptionName(optionAt(normalized, id))),
    ).toEqual(['required', 'allowedFileTypes', 'maxFiles', 'maxFileSize']);
  });

  test('interleaved ungrouped members keep params order', () => {
    const normalized = normalizeWidget(interleavedWidget);
    const ungrouped = normalized.containers.find((c) => c.isUngrouped);

    expect(
      ungrouped?.memberIds.map((id) => getOptionName(optionAt(normalized, id))),
    ).toEqual(['ungroupedA', 'ungroupedB', 'ungroupedC']);
  });
});

describe('round-trip: normalize then serialize with zero ops is byte-identical', () => {
  test.each(fixtures)(
    '$name params and categories round-trip',
    ({ widget }) => {
      const result = serializeAgainst(normalizeWidget(widget), widget);

      expect(result.paramsJson).toBe(widget.params);
      expect(result.categoriesJson).toBe(widget.optionsCategories);
    },
  );
});

describe('matchPristineDraft: name correspondence with positional tiebreak', () => {
  test('a rename reads as one removal and one addition', () => {
    const pristineN = normalizeWidget(multiFileUpload);
    const draftN = renameOption({
      id: findId(pristineN, 'required'),
      name: 'requiredRenamed',
      normalized: pristineN,
    }).options;

    const correspondence = matchPristineDraft(pristineN, draftN);

    expect(correspondence.removed.length).toBe(1);
    expect(correspondence.added.length).toBe(1);
  });

  test('removing one duplicate leaves a single positional correspondence', () => {
    const pristineN = normalizeWidget(duplicateNameWidget);
    const draftN = removeOption(pristineN, pristineN.paramOrder[0]);

    const correspondence = matchPristineDraft(pristineN, draftN);

    expect(correspondence.survivors.size).toBe(1);
    expect(correspondence.removed.length).toBe(1);
    expect(correspondence.added.length).toBe(0);
  });

  test('an added option has no pristine correspondence', () => {
    const pristineN = normalizeWidget(multiFileUpload);
    const draftN = addOption({
      containerId: UNGROUPED_CONTAINER_ID,
      normalized: pristineN,
      option: { name: 'fresh', type: 'variable' },
    });

    const correspondence = matchPristineDraft(pristineN, draftN);

    expect(correspondence.added.length).toBe(1);
    expect(correspondence.removed.length).toBe(0);
  });
});

describe('gesture updateOptionContent: minimal textual change', () => {
  test('editing one option changes only that option in params', () => {
    const normalized = normalizeWidget(multiFileUpload);
    const id = findId(normalized, 'required');
    const edited = updateOptionContent({
      id,
      normalized,
      option: { ...optionAt(normalized, id), label: 'Is required' },
    });

    const { categoriesJson, paramsJson } = serializeAgainst(
      edited,
      multiFileUpload,
    );

    expect(categoriesJson).toBe(multiFileUpload.optionsCategories);
    expect(paramsJson).not.toBe(multiFileUpload.params);
    expect(paramsJson.replace('"Is required"', '"Required"')).toBe(
      multiFileUpload.params,
    );
  });

  test('editing back to the original content restores byte-identical fields', () => {
    const normalized = normalizeWidget(multiFileUpload);
    const id = findId(normalized, 'required');
    const original = optionAt(normalized, id);
    const edited = updateOptionContent({
      id,
      normalized,
      option: { ...original, label: 'Is required' },
    });
    const restored = updateOptionContent({
      id,
      normalized: edited,
      option: original,
    });

    expect(serializeAgainst(restored, multiFileUpload)).toEqual({
      categoriesJson: multiFileUpload.optionsCategories,
      paramsJson: multiFileUpload.params,
    });
  });
});

describe('gesture addOption: appends to params end and to the target container', () => {
  test('a new option lands at params end and at the container members end', () => {
    const normalized = normalizeWidget(multiFileUpload);
    const added = addOption({
      containerId: 'cat-0',
      normalized,
      option: { name: 'extraOption', type: 'variable' },
    });

    const { categoriesJson, paramsJson } = serializeAgainst(
      added,
      multiFileUpload,
    );
    const params = JSON.parse(paramsJson);
    const validationMembers = membersOf(categoriesJson, 0);

    expect(params.length).toBe(JSON.parse(multiFileUpload.params).length + 1);
    expect(params[params.length - 1]).toEqual({
      name: 'extraOption',
      type: 'variable',
    });
    expect(validationMembers[validationMembers.length - 1]).toBe('extraOption');
  });

  test('adding then removing the same option restores byte-identical fields', () => {
    const normalized = normalizeWidget(multiFileUpload);
    const added = addOption({
      containerId: 'cat-0',
      normalized,
      option: { name: 'extraOption', type: 'variable' },
    });
    const newId = added.paramOrder[added.paramOrder.length - 1];
    const removed = removeOption(added, newId);

    expect(serializeAgainst(removed, multiFileUpload)).toEqual({
      categoriesJson: multiFileUpload.optionsCategories,
      paramsJson: multiFileUpload.params,
    });
  });
});

describe('gesture removeOption: collapse with position preserved for survivors', () => {
  test('removing an ungrouped option collapses params and leaves categories verbatim', () => {
    const normalized = normalizeWidget(multiFileUpload);
    const removed = removeOption(normalized, findId(normalized, 'disabled'));

    const { categoriesJson, paramsJson } = serializeAgainst(
      removed,
      multiFileUpload,
    );
    const params = JSON.parse(paramsJson);

    expect(categoriesJson).toBe(multiFileUpload.optionsCategories);
    expect(params.some((o: OptionObject) => o.name === 'disabled')).toBe(false);
    expect(params.length).toBe(JSON.parse(multiFileUpload.params).length - 1);
  });

  test('removing a grouped option drops it from its category members', () => {
    const normalized = normalizeWidget(multiFileUpload);
    const removed = removeOption(normalized, findId(normalized, 'required'));

    const { categoriesJson } = serializeAgainst(removed, multiFileUpload);

    expect(membersOf(categoriesJson, 0)).not.toContain('required');
  });
});

describe('gesture moveOption: membership change, survivors hold params position', () => {
  test('moving a grouped option to Ungrouped leaves params byte-identical', () => {
    const normalized = normalizeWidget(multiFileUpload);
    const moved = moveOption({
      id: findId(normalized, 'required'),
      normalized,
      targetContainerId: UNGROUPED_CONTAINER_ID,
    });

    const { categoriesJson, paramsJson } = serializeAgainst(
      moved,
      multiFileUpload,
    );

    expect(paramsJson).toBe(multiFileUpload.params);
    expect(membersOf(categoriesJson, 0)).not.toContain('required');
  });

  test('moving an ungrouped option into a container appends at members end', () => {
    const normalized = normalizeWidget(multiFileUpload);
    const moved = moveOption({
      id: findId(normalized, 'disabled'),
      normalized,
      targetContainerId: 'cat-0',
    });

    const { categoriesJson, paramsJson } = serializeAgainst(
      moved,
      multiFileUpload,
    );
    const validationMembers = membersOf(categoriesJson, 0);

    expect(paramsJson).toBe(multiFileUpload.params);
    expect(validationMembers[validationMembers.length - 1]).toBe('disabled');
  });

  test('moving a member out and back to a container it was last in restores fields', () => {
    const normalized = normalizeWidget(multiFileUpload);
    const id = findId(normalized, 'maxFileSize');
    const out = moveOption({
      id,
      normalized,
      targetContainerId: UNGROUPED_CONTAINER_ID,
    });
    const back = moveOption({
      id,
      normalized: out,
      targetContainerId: 'cat-0',
    });

    expect(serializeAgainst(back, multiFileUpload)).toEqual({
      categoriesJson: multiFileUpload.optionsCategories,
      paramsJson: multiFileUpload.params,
    });
  });
});

describe('gesture renameOption: collision surfaced, not merged', () => {
  test('renaming to an existing name surfaces the colliding id', () => {
    const normalized = normalizeWidget(multiFileUpload);
    const result = renameOption({
      id: findId(normalized, 'disabled'),
      name: 'required',
      normalized,
    });

    expect(result.collidesWith).toBe(findId(normalized, 'required'));
  });

  test('renaming to a free name reports no collision', () => {
    const normalized = normalizeWidget(multiFileUpload);
    const result = renameOption({
      id: findId(normalized, 'disabled'),
      name: 'brandNewName',
      normalized,
    });

    expect(result.collidesWith).toBeNull();
  });

  test('renaming then renaming back restores byte-identical fields', () => {
    const normalized = normalizeWidget(multiFileUpload);
    const id = findId(normalized, 'label');
    const renamed = renameOption({
      id,
      name: 'labelRenamed',
      normalized,
    }).options;
    const back = renameOption({
      id,
      name: 'label',
      normalized: renamed,
    }).options;

    expect(serializeAgainst(back, multiFileUpload)).toEqual({
      categoriesJson: multiFileUpload.optionsCategories,
      paramsJson: multiFileUpload.params,
    });
  });
});

describe('serialize: returning members land at their pristine position', () => {
  test('moving a middle member out and back restores its pristine index', () => {
    const normalized = normalizeWidget(multiFileUpload);
    const id = findId(normalized, 'maxFiles');
    const out = moveOption({
      id,
      normalized,
      pristineId: id,
      pristineNormalized: normalized,
      targetContainerId: UNGROUPED_CONTAINER_ID,
    });
    const back = moveOption({
      id,
      normalized: out,
      pristineId: id,
      pristineNormalized: normalized,
      targetContainerId: 'cat-0',
    });

    const { categoriesJson } = serializeAgainst(back, multiFileUpload);

    expect(membersOf(categoriesJson, 0)).toEqual([
      'required',
      'allowedFileTypes',
      'maxFiles',
      'maxFileSize',
    ]);
    expect(membersOf(categoriesJson, 0)[2]).toBe('maxFiles');
  });

  test('moving a member to a different category appends at that end', () => {
    const normalized = normalizeWidget(multiFileUpload);
    const moved = moveOption({
      id: findId(normalized, 'maxFiles'),
      normalized,
      targetContainerId: 'cat-1',
    });

    const { categoriesJson } = serializeAgainst(moved, multiFileUpload);
    const contentMembers = membersOf(categoriesJson, 1);

    expect(membersOf(categoriesJson, 0)).not.toContain('maxFiles');
    expect(contentMembers[contentMembers.length - 1]).toBe('maxFiles');
  });
});

describe('commit anchoring: gestures are idempotent against the save point', () => {
  const commit = (next: NormalizedOptions, current: Widget): Widget => {
    const { categoriesJson, paramsJson } = serialize(next, {
      pristineCategoriesJson: multiFileUpload.optionsCategories,
      pristineParamsJson: multiFileUpload.params,
    });

    return {
      ...current,
      optionsCategories: categoriesJson,
      params: paramsJson,
    };
  };

  test('moving a middle member out and back is byte-equal on both fields', () => {
    const pristineN = normalizeWidget(multiFileUpload);
    const firstId = findId(pristineN, 'maxFiles');
    const afterOut = commit(
      moveOption({
        id: firstId,
        normalized: pristineN,
        pristineId: firstId,
        pristineNormalized: pristineN,
        targetContainerId: UNGROUPED_CONTAINER_ID,
      }),
      multiFileUpload,
    );

    const second = normalizeWidget(afterOut);
    const secondId = findId(second, 'maxFiles');
    const secondPristineId = matchPristineDraft(
      pristineN,
      second,
    ).survivors.get(secondId);
    const afterBack = commit(
      moveOption({
        id: secondId,
        normalized: second,
        pristineId: secondPristineId,
        pristineNormalized: pristineN,
        targetContainerId: 'cat-0',
      }),
      afterOut,
    );

    expect(afterBack.params).toBe(multiFileUpload.params);
    expect(afterBack.optionsCategories).toBe(multiFileUpload.optionsCategories);
  });

  test('add, edit, then move out-and-back keeps only the intended diffs', () => {
    const pristineN = normalizeWidget(multiFileUpload);
    const first = pristineN;
    const afterAdd = commit(
      addOption({
        containerId: 'cat-0',
        normalized: first,
        option: { name: 'extraX', type: 'variable' },
      }),
      multiFileUpload,
    );

    const second = normalizeWidget(afterAdd);
    const labelId = findId(second, 'label');
    const afterEdit = commit(
      updateOptionContent({
        id: labelId,
        normalized: second,
        option: { ...optionAt(second, labelId), label: 'Field label' },
      }),
      afterAdd,
    );

    const third = normalizeWidget(afterEdit);
    const thirdId = findId(third, 'maxFiles');
    const thirdPristineId = matchPristineDraft(pristineN, third).survivors.get(
      thirdId,
    );
    const afterOut = commit(
      moveOption({
        id: thirdId,
        normalized: third,
        pristineId: thirdPristineId,
        pristineNormalized: pristineN,
        targetContainerId: UNGROUPED_CONTAINER_ID,
      }),
      afterEdit,
    );

    const fourth = normalizeWidget(afterOut);
    const fourthId = findId(fourth, 'maxFiles');
    const fourthPristineId = matchPristineDraft(
      pristineN,
      fourth,
    ).survivors.get(fourthId);
    const afterBack = commit(
      moveOption({
        id: fourthId,
        normalized: fourth,
        pristineId: fourthPristineId,
        pristineNormalized: pristineN,
        targetContainerId: 'cat-0',
      }),
      afterOut,
    );

    const params = JSON.parse(afterBack.params);
    const label = params.find(
      (option: OptionObject) => option.name === 'label',
    );

    expect(params[params.length - 1]).toEqual({
      name: 'extraX',
      type: 'variable',
    });
    expect(label.label).toBe('Field label');
    expect(membersOf(afterBack.optionsCategories, 0)).toEqual([
      'required',
      'allowedFileTypes',
      'maxFiles',
      'maxFileSize',
      'extraX',
    ]);
  });
});

describe('parse failure contract', () => {
  test('malformed params json yields null', () => {
    expect(normalize('not json', '[]')).toBeNull();
  });

  test('malformed categories json yields null', () => {
    expect(normalize('[]', '{bad')).toBeNull();
  });

  test('a non-array params payload yields null', () => {
    expect(normalize('{}', '[]')).toBeNull();
  });

  test('valid empty payloads normalize to an Ungrouped-only model', () => {
    const normalized = normalize('[]', '[]');

    expect(normalized).not.toBeNull();
    expect(normalized?.containers.length).toBe(1);
    expect(normalized?.containers[0].id).toBe(UNGROUPED_CONTAINER_ID);
  });
});

describe('gesture moveOption: targetIndex lands at an explicit position', () => {
  test('moving into a named category at an index inserts there', () => {
    const normalized = normalizeWidget(multiFileUpload);
    const moved = moveOption({
      id: findId(normalized, 'disabled'),
      normalized,
      targetContainerId: 'cat-0',
      targetIndex: 1,
    });

    const { categoriesJson } = serializeAgainst(moved, multiFileUpload);

    expect(membersOf(categoriesJson, 0)).toEqual([
      'required',
      'disabled',
      'allowedFileTypes',
      'maxFiles',
      'maxFileSize',
    ]);
  });

  test('an explicit targetIndex wins over pristine homecoming', () => {
    const pristineN = normalizeWidget(multiFileUpload);
    const id = findId(pristineN, 'maxFiles');
    const out = moveOption({
      id,
      normalized: pristineN,
      pristineId: id,
      pristineNormalized: pristineN,
      targetContainerId: UNGROUPED_CONTAINER_ID,
    });
    const back = moveOption({
      id,
      normalized: out,
      pristineId: id,
      pristineNormalized: pristineN,
      targetContainerId: 'cat-0',
      targetIndex: 0,
    });

    const { categoriesJson } = serializeAgainst(back, multiFileUpload);

    expect(membersOf(categoriesJson, 0)).toEqual([
      'maxFiles',
      'required',
      'allowedFileTypes',
      'maxFileSize',
    ]);
  });
});

describe('gesture moveOption: pristine-aware homecoming (dropdown default)', () => {
  test('moving out and back to its pristine container with no targetIndex restores byte-identical fields', () => {
    const pristineN = normalizeWidget(multiFileUpload);
    const id = findId(pristineN, 'maxFiles');
    const out = moveOption({
      id,
      normalized: pristineN,
      pristineId: id,
      pristineNormalized: pristineN,
      targetContainerId: UNGROUPED_CONTAINER_ID,
    });
    const back = moveOption({
      id,
      normalized: out,
      pristineId: id,
      pristineNormalized: pristineN,
      targetContainerId: 'cat-0',
    });

    expect(serializeAgainst(back, multiFileUpload)).toEqual({
      categoriesJson: multiFileUpload.optionsCategories,
      paramsJson: multiFileUpload.params,
    });
  });

  test('moving to a container that is not its pristine container still appends', () => {
    const pristineN = normalizeWidget(multiFileUpload);
    const id = findId(pristineN, 'required');
    const moved = moveOption({
      id,
      normalized: pristineN,
      pristineId: id,
      pristineNormalized: pristineN,
      targetContainerId: 'cat-1',
    });

    const { categoriesJson } = serializeAgainst(moved, multiFileUpload);

    expect(membersOf(categoriesJson, 0)).not.toContain('required');
    const contentMembers = membersOf(categoriesJson, 1);
    expect(contentMembers[contentMembers.length - 1]).toBe('required');
  });
});

describe('gesture reorderOptionInContainer: named category', () => {
  test('reordering a member permutes only that category and leaves params untouched', () => {
    const normalized = normalizeWidget(multiFileUpload);
    const reordered = reorderOptionInContainer({
      id: findId(normalized, 'maxFiles'),
      normalized,
      targetIndex: 0,
    });

    const { categoriesJson, paramsJson } = serializeAgainst(
      reordered,
      multiFileUpload,
    );

    expect(paramsJson).toBe(multiFileUpload.params);
    expect(membersOf(categoriesJson, 0)).toEqual([
      'maxFiles',
      'required',
      'allowedFileTypes',
      'maxFileSize',
    ]);
    expect(membersOf(categoriesJson, 1)).toEqual([
      'dropTitle',
      'dropSubtitle',
      'addMoreText',
      'removeText',
    ]);
  });

  test('reordering to the current index is a no-op', () => {
    const normalized = normalizeWidget(multiFileUpload);
    const reordered = reorderOptionInContainer({
      id: findId(normalized, 'maxFiles'),
      normalized,
      targetIndex: 2,
    });

    expect(serializeAgainst(reordered, multiFileUpload)).toEqual({
      categoriesJson: multiFileUpload.optionsCategories,
      paramsJson: multiFileUpload.params,
    });
  });

  test('reorder then reorder back restores byte-identical categories', () => {
    const normalized = normalizeWidget(multiFileUpload);
    const id = findId(normalized, 'maxFiles');
    const away = reorderOptionInContainer({ id, normalized, targetIndex: 0 });
    const back = reorderOptionInContainer({
      id,
      normalized: away,
      targetIndex: 2,
    });

    expect(serializeAgainst(back, multiFileUpload)).toEqual({
      categoriesJson: multiFileUpload.optionsCategories,
      paramsJson: multiFileUpload.params,
    });
  });
});

describe('gesture reorderOptionInContainer: ungrouped single-splice', () => {
  test('never touches any named category membership', () => {
    const normalized = normalizeWidget(multiFileUpload);
    const namedBefore = normalized.containers
      .filter((container) => !container.isUngrouped)
      .map((container) => container.memberIds);

    const reordered = reorderOptionInContainer({
      id: findId(normalized, 'disabled'),
      normalized,
      targetIndex: 0,
    });
    const namedAfter = reordered.containers
      .filter((container) => !container.isUngrouped)
      .map((container) => container.memberIds);

    expect(namedAfter).toEqual(namedBefore);
  });

  test('preserves the relative order of every other option (single-splice property)', () => {
    const normalized = normalizeWidget(multiFileUpload);
    const id = findId(normalized, 'disabled');
    const othersBefore = normalized.paramOrder.filter((entry) => entry !== id);

    const reordered = reorderOptionInContainer({
      id,
      normalized,
      targetIndex: 3,
    });
    const othersAfter = reordered.paramOrder.filter((entry) => entry !== id);

    expect(othersAfter).toEqual(othersBefore);
  });

  test('display index maps to the corresponding paramOrder position among ungrouped options', () => {
    const normalized = normalizeWidget(multiFileUpload);
    const reordered = reorderOptionInContainer({
      id: findId(normalized, 'disabled'),
      normalized,
      targetIndex: 3,
    });

    expect(ungroupedNamesInOrder(reordered)).toEqual([
      'property',
      'model',
      'assetProperty',
      'disabled',
      'label',
      'value',
      'valueRequiredMessage',
    ]);
  });

  test('a targetIndex at or beyond the ungrouped count lands after the last ungrouped option', () => {
    const normalized = normalizeWidget(multiFileUpload);
    const reordered = reorderOptionInContainer({
      id: findId(normalized, 'disabled'),
      normalized,
      targetIndex: 999,
    });

    const ungroupedNames = ungroupedNamesInOrder(reordered);

    expect(ungroupedNames[ungroupedNames.length - 1]).toBe('disabled');
  });

  test('reordering an ungrouped option writes only params, categories stay byte-identical', () => {
    const normalized = normalizeWidget(multiFileUpload);
    const reordered = reorderOptionInContainer({
      id: findId(normalized, 'disabled'),
      normalized,
      targetIndex: 0,
    });

    const { categoriesJson, paramsJson } = serializeAgainst(
      reordered,
      multiFileUpload,
    );

    expect(categoriesJson).toBe(multiFileUpload.optionsCategories);
    expect(paramsJson).not.toBe(multiFileUpload.params);
  });

  test('reorder then reorder back restores byte-identical params', () => {
    const normalized = normalizeWidget(multiFileUpload);
    const id = findId(normalized, 'model');
    const away = reorderOptionInContainer({ id, normalized, targetIndex: 0 });
    const back = reorderOptionInContainer({
      id,
      normalized: away,
      targetIndex: 1,
    });

    expect(serializeAgainst(back, multiFileUpload)).toEqual({
      categoriesJson: multiFileUpload.optionsCategories,
      paramsJson: multiFileUpload.params,
    });
  });
});

describe('gesture reorderCategory: containers-only, Ungrouped pinned last', () => {
  test('swapping two named categories writes only categories, params stay byte-identical', () => {
    const normalized = normalizeWidget(multiFileUpload);
    const reordered = reorderCategory({
      label: 'Content',
      normalized,
      targetIndex: 0,
    });

    const { categoriesJson, paramsJson } = serializeAgainst(
      reordered,
      multiFileUpload,
    );

    expect(paramsJson).toBe(multiFileUpload.params);
    expect(
      JSON.parse(categoriesJson).map((c: { label: string }) => c.label),
    ).toEqual(['Content', 'Validation']);
  });

  test('reordering to the current index is a no-op', () => {
    const normalized = normalizeWidget(multiFileUpload);
    const reordered = reorderCategory({
      label: 'Validation',
      normalized,
      targetIndex: 0,
    });

    expect(serializeAgainst(reordered, multiFileUpload)).toEqual({
      categoriesJson: multiFileUpload.optionsCategories,
      paramsJson: multiFileUpload.params,
    });
  });

  test('reorder then reorder back restores byte-identical categories', () => {
    const normalized = normalizeWidget(multiFileUpload);
    const away = reorderCategory({
      label: 'Content',
      normalized,
      targetIndex: 0,
    });
    const back = reorderCategory({
      label: 'Content',
      normalized: away,
      targetIndex: 1,
    });

    expect(serializeAgainst(back, multiFileUpload)).toEqual({
      categoriesJson: multiFileUpload.optionsCategories,
      paramsJson: multiFileUpload.params,
    });
  });

  test('Ungrouped can never be moved and always stays last, even with an out-of-range targetIndex', () => {
    const normalized = normalizeWidget(multiFileUpload);
    const reordered = reorderCategory({
      label: 'Validation',
      normalized,
      targetIndex: 999,
    });

    expect(reordered.containers.map((container) => container.label)).toEqual([
      'Content',
      'Validation',
      UNGROUPED_LABEL,
    ]);
    expect(
      reordered.containers[reordered.containers.length - 1].isUngrouped,
    ).toBe(true);
  });

  test('a label that does not match any named category is a no-op', () => {
    const normalized = normalizeWidget(multiFileUpload);
    const reordered = reorderCategory({
      label: UNGROUPED_LABEL,
      normalized,
      targetIndex: 0,
    });

    expect(reordered.containers.map((container) => container.label)).toEqual(
      normalized.containers.map((container) => container.label),
    );
  });
});

describe('composed sequence: move to Ungrouped then reorder within it', () => {
  test('moving a grouped option out then reordering it produces the exact params splice and a shrunk category', () => {
    const normalized = normalizeWidget(multiFileUpload);
    const id = findId(normalized, 'required');
    const movedOut = moveOption({
      id,
      normalized,
      targetContainerId: UNGROUPED_CONTAINER_ID,
    });
    const reordered = reorderOptionInContainer({
      id,
      normalized: movedOut,
      targetIndex: 0,
    });

    const { categoriesJson, paramsJson } = serializeAgainst(
      reordered,
      multiFileUpload,
    );

    expect(paramNamesInOrder(paramsJson)).toEqual([
      'required',
      'property',
      'model',
      'assetProperty',
      'label',
      'value',
      'disabled',
      'allowedFileTypes',
      'maxFiles',
      'maxFileSize',
      'dropTitle',
      'dropSubtitle',
      'addMoreText',
      'removeText',
      'valueRequiredMessage',
    ]);
    expect(membersOf(categoriesJson, 0)).toEqual([
      'allowedFileTypes',
      'maxFiles',
      'maxFileSize',
    ]);
    expect(membersOf(categoriesJson, 1)).toEqual([
      'dropTitle',
      'dropSubtitle',
      'addMoreText',
      'removeText',
    ]);
  });
});

describe('restoreOption: op-level homecoming for a removed option', () => {
  test('restores a removed grouped option at its pristine params index and category index', () => {
    const pristineN = normalizeWidget(multiFileUpload);
    const pristineId = findId(pristineN, 'maxFiles');
    const paramIndex = pristineN.paramOrder.indexOf(pristineId);
    const { label, memberIndex } = getOptionMembership(pristineN, pristineId);
    const draftN = removeOption(pristineN, pristineId);

    const restored = restoreOption({
      memberIndex,
      normalized: draftN,
      option: optionAt(pristineN, pristineId),
      paramIndex,
      targetLabel: label,
    });

    expect(serializeAgainst(restored, multiFileUpload)).toEqual({
      categoriesJson: multiFileUpload.optionsCategories,
      paramsJson: multiFileUpload.params,
    });
  });

  test('restores a removed ungrouped option at its pristine params index without touching categories', () => {
    const pristineN = normalizeWidget(multiFileUpload);
    const pristineId = findId(pristineN, 'disabled');
    const paramIndex = pristineN.paramOrder.indexOf(pristineId);
    const { label, memberIndex } = getOptionMembership(pristineN, pristineId);
    const draftN = removeOption(pristineN, pristineId);

    const restored = restoreOption({
      memberIndex,
      normalized: draftN,
      option: optionAt(pristineN, pristineId),
      paramIndex,
      targetLabel: label,
    });

    expect(serializeAgainst(restored, multiFileUpload)).toEqual({
      categoriesJson: multiFileUpload.optionsCategories,
      paramsJson: multiFileUpload.params,
    });
  });
});

describe('gesture renameOption: renaming to an empty name never reports a collision', () => {
  test('renaming an option to an empty name returns no collision even when another nameless option exists', () => {
    const normalized = normalizeWidget(namelessWidget);
    const namedId = findId(normalized, 'named');

    const result = renameOption({ id: namedId, name: '', normalized });

    expect(result.collidesWith).toBeNull();
    expect(getOptionName(optionAt(result.options, namedId))).toBe('');
  });
});

describe('gesture moveOption: an unknown target container id is a no-op', () => {
  test('moving to a nonexistent container removes it from its category without adding it elsewhere', () => {
    const normalized = normalizeWidget(multiFileUpload);
    const id = findId(normalized, 'required');
    const moved = moveOption({
      id,
      normalized,
      targetContainerId: 'does-not-exist',
    });

    expect(getOptionMembership(moved, id)).toEqual({
      label: UNGROUPED_LABEL,
      memberIndex: -1,
    });
    expect(moved.paramOrder).toEqual(normalized.paramOrder);
  });
});

describe('gesture moveOption: an explicit targetIndex into Ungrouped is a no-op', () => {
  test('moving into Ungrouped with a targetIndex leaves paramOrder untouched (index applies only to named containers)', () => {
    const normalized = normalizeWidget(multiFileUpload);
    const id = findId(normalized, 'required');
    const moved = moveOption({
      id,
      normalized,
      targetContainerId: UNGROUPED_CONTAINER_ID,
      targetIndex: 0,
    });

    expect(moved.paramOrder).toEqual(normalized.paramOrder);
    expect(getOptionMembership(moved, id)).toEqual({
      label: UNGROUPED_LABEL,
      memberIndex: -1,
    });
  });
});

describe('gesture moveOption: pristine-aware homecoming back into Ungrouped', () => {
  test('moving an originally-ungrouped option out then home restores its ungrouped position', () => {
    const pristineN = normalizeWidget(interleavedWidget);
    const id = findId(pristineN, 'ungroupedB');
    const out = moveOption({
      id,
      normalized: pristineN,
      pristineId: id,
      pristineNormalized: pristineN,
      targetContainerId: 'cat-0',
    });
    const back = moveOption({
      id,
      normalized: out,
      pristineId: id,
      pristineNormalized: pristineN,
      targetContainerId: UNGROUPED_CONTAINER_ID,
    });

    expect(ungroupedNamesInOrder(back)).toEqual([
      'ungroupedA',
      'ungroupedB',
      'ungroupedC',
    ]);
    expect(serializeAgainst(back, interleavedWidget).categoriesJson).toBe(
      interleavedWidget.optionsCategories,
    );
  });

  test('reinserts the sole ungrouped option at the end when no other ungrouped options exist', () => {
    const params = JSON.stringify([
      { name: 'onlyUngrouped', type: 'variable' },
      { name: 'grouped1', type: 'variable' },
    ]);
    const categories = JSON.stringify([
      { label: 'Cat', members: ['grouped1'] },
    ]);
    const built = normalize(params, categories);
    if (built === null) throw new Error('expected normalize to succeed');

    const id = findId(built, 'onlyUngrouped');
    const out = moveOption({
      id,
      normalized: built,
      pristineId: id,
      pristineNormalized: built,
      targetContainerId: 'cat-0',
    });
    const back = moveOption({
      id,
      normalized: out,
      pristineId: id,
      pristineNormalized: built,
      targetContainerId: UNGROUPED_CONTAINER_ID,
    });

    expect(ungroupedNamesInOrder(back)).toEqual(['onlyUngrouped']);
  });
});

describe('gesture swapOptionInContainer: invalid targetIndex is a no-op', () => {
  test('an out-of-range index among ungrouped options leaves paramOrder unchanged', () => {
    const normalized = normalizeWidget(interleavedWidget);
    const id = findId(normalized, 'ungroupedA');

    const swapped = swapOptionInContainer({ id, normalized, targetIndex: 99 });

    expect(swapped.paramOrder).toEqual(normalized.paramOrder);
  });

  test('an out-of-range index within a named category leaves its members unchanged', () => {
    const normalized = normalizeWidget(interleavedWidget);
    const id = findId(normalized, 'groupedX');

    const swapped = swapOptionInContainer({ id, normalized, targetIndex: 99 });
    const container = swapped.containers.find(
      (candidate) => candidate.label === 'Group',
    );
    const pristineContainer = normalized.containers.find(
      (candidate) => candidate.label === 'Group',
    );

    expect(container?.memberIds).toEqual(pristineContainer?.memberIds);
  });
});

describe('gesture swapCategory: no-op guards', () => {
  test('a label absent from the named containers leaves the container order unchanged', () => {
    const normalized = normalizeWidget(multiFileUpload);

    const swapped = swapCategory({
      label: 'Nonexistent',
      normalized,
      targetIndex: 0,
    });

    expect(swapped.containers.map((container) => container.label)).toEqual(
      normalized.containers.map((container) => container.label),
    );
  });

  test('an out-of-range targetIndex leaves the container order unchanged', () => {
    const normalized = normalizeWidget(multiFileUpload);

    const swapped = swapCategory({
      label: 'Validation',
      normalized,
      targetIndex: 99,
    });

    expect(swapped.containers.map((container) => container.label)).toEqual(
      normalized.containers.map((container) => container.label),
    );
  });
});
