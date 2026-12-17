import {
  getOptionName,
  matchPristineDraft,
  normalize,
  occurrenceOf,
  UNGROUPED_LABEL,
  type DraftCorrespondence,
  type NormalizedOptions,
  type OptionId,
  type OptionObject,
} from '@/lib/options/normalizedOptions';
import type { DependencySpec } from '@/lib/dependencies';
import { parseJsonArray, parseJsonObject } from '@/lib/json/parseJson';
import type { Widget, WidgetOptionsCategory } from '@/shared';
import { diffKeyedItemsIndexed } from './keyedDiff';
import { computeDisplacedOrder, type OrderMover } from './orderMovers';
import { diffLines, groupLineHunks } from './lineDiff';
import { diffObjectProperties } from './objectDiff';
import { buildOccurrenceSuffix, countMatching } from './occurrence';
import type {
  ChangeGroup,
  ChangeHunk,
  ChangeItem,
  ChangeKind,
  ChangeLocation,
  ChangeProperty,
  EditorTab,
  RevertTarget,
} from './types';

const normalizeScalar = (value: unknown): string => String(value ?? '');

const toRecord = (value: unknown): Record<string, unknown> =>
  typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {};

const formatScalar = (value: unknown): string => {
  if (value === undefined || value === null || value === '') return '—';
  if (typeof value === 'string') return value;
  return JSON.stringify(value);
};

const SCALAR_METADATA_FIELDS: (keyof Widget)[] = [
  'displayName',
  'category',
  'description',
  'purpose',
  'instructions',
  'tags',
  'icon',
  'type',
];

const buildMetadataItems = (pristine: Widget, draft: Widget): ChangeItem[] =>
  SCALAR_METADATA_FIELDS.filter(
    (key) => normalizeScalar(pristine[key]) !== normalizeScalar(draft[key]),
  ).map((key) => ({
    id: `metadata:${key}`,
    kind: 'modified',
    label: key,
    location: { fieldKey: key, tab: 'metadata' },
    next: formatScalar(draft[key]),
    previous: formatScalar(pristine[key]),
    revertTarget: { fieldKey: key, kind: 'field' },
  }));

interface CodeHunkField {
  fieldKey: 'jss' | 'jsx' | 'prefab' | 'example' | 'metadata';
  label: string;
  tab: EditorTab;
}

const describeHunkLocation = (
  label: string,
  originalStartLine: number,
  lineCount: number,
): string =>
  lineCount > 1
    ? `${label} · lines ${originalStartLine}–${originalStartLine + lineCount - 1}`
    : `${label} · line ${originalStartLine}`;

const takeSnippet = (lines: string[]): string => {
  const line = lines.find((candidate) => candidate.trim() !== '') ?? lines[0];
  return (line ?? '').trim();
};

const buildFieldHunks = (
  pristine: Widget,
  draft: Widget,
  field: CodeHunkField,
): ChangeHunk[] => {
  const previous = normalizeScalar(pristine[field.fieldKey]);
  const next = normalizeScalar(draft[field.fieldKey]);

  if (previous === next) return [];

  const ops = diffLines(previous, next);

  return groupLineHunks(ops).map((hunk) => {
    const kind: ChangeKind =
      hunk.removedLines.length > 0 && hunk.addedLines.length > 0
        ? 'modified'
        : hunk.addedLines.length > 0
          ? 'added'
          : 'removed';
    const lineCount = Math.max(
      hunk.addedLines.length,
      hunk.removedLines.length,
    );

    return {
      delta: {
        added: hunk.addedLines.length,
        removed: hunk.removedLines.length,
      },
      id: `code:${field.fieldKey}:${hunk.startOpIndex}`,
      kind,
      location: {
        fieldKey: field.fieldKey,
        subKey: String(hunk.startOpIndex),
        tab: field.tab,
      },
      revealLine:
        hunk.addedLines.length > 0 ? hunk.modifiedStartLine : undefined,
      revertTarget: {
        fieldKey: field.fieldKey,
        hunkEndOpIndex: hunk.endOpIndex,
        hunkStartOpIndex: hunk.startOpIndex,
        kind: 'code-hunk',
      },
      snippet: takeSnippet([...hunk.addedLines, ...hunk.removedLines]),
      summary: describeHunkLocation(
        field.label,
        hunk.originalStartLine,
        lineCount,
      ),
    };
  });
};

interface KeyedArrayFamily<Item> {
  buildLabel: (item: Item) => string;
  describeAdded: (item: Item) => string;
  describeRemoved: (item: Item) => string;
  familyLabel: string;
  fieldKey: keyof Widget;
  getKey: (item: Item) => string;
  propertyExcludeKeys?: string[];
  tab: EditorTab;
}

const buildKeyedArrayItems = <Item>(
  pristine: Widget,
  draft: Widget,
  family: KeyedArrayFamily<Item>,
): ChangeItem[] => {
  const previousItems = parseJsonArray<Item>(
    normalizeScalar(pristine[family.fieldKey]),
  );
  const nextItems = parseJsonArray<Item>(
    normalizeScalar(draft[family.fieldKey]),
  );

  if (previousItems === null || nextItems === null) {
    return normalizeScalar(pristine[family.fieldKey]) ===
      normalizeScalar(draft[family.fieldKey])
      ? []
      : [
          {
            id: `${family.fieldKey}:opaque`,
            kind: 'modified',
            label: `${family.familyLabel} (raw)`,
            location: { fieldKey: family.fieldKey, tab: family.tab },
            revertTarget: { fieldKey: family.fieldKey, kind: 'field' },
          },
        ];
  }

  const { added, modified, removed } = diffKeyedItemsIndexed(
    previousItems,
    nextItems,
    family.getKey,
  );

  return [
    ...added.map(({ item, occurrenceIndex }) => {
      const key = family.getKey(item);
      const suffix = buildOccurrenceSuffix(
        occurrenceIndex,
        countMatching(nextItems, key, family.getKey),
      );

      return {
        id: `${family.fieldKey}:${key}${suffix}:add`,
        kind: 'added' as const,
        label: family.describeAdded(item),
        location: { fieldKey: family.fieldKey, subKey: key, tab: family.tab },
        revertTarget: {
          fieldKey: family.fieldKey,
          itemKey: key,
          kind: 'array-item' as const,
          occurrenceIndex,
        },
      };
    }),
    ...removed.map(({ item, occurrenceIndex }) => {
      const key = family.getKey(item);
      const suffix = buildOccurrenceSuffix(
        occurrenceIndex,
        countMatching(previousItems, key, family.getKey),
      );

      return {
        id: `${family.fieldKey}:${key}${suffix}:remove`,
        kind: 'removed' as const,
        label: family.describeRemoved(item),
        location: { fieldKey: family.fieldKey, subKey: key, tab: family.tab },
        revertTarget: {
          fieldKey: family.fieldKey,
          itemKey: key,
          kind: 'array-item' as const,
          occurrenceIndex,
        },
      };
    }),
    ...modified.map(({ key, next, nextOccurrenceIndex, previous }) => {
      const suffix = buildOccurrenceSuffix(
        nextOccurrenceIndex,
        countMatching(nextItems, key, family.getKey),
      );

      const children: ChangeProperty[] = diffObjectProperties(
        toRecord(previous),
        toRecord(next),
        family.propertyExcludeKeys,
      ).map((propertyDiff) => ({
        id: `${family.fieldKey}:${key}${suffix}:${propertyDiff.key}`,
        kind:
          propertyDiff.kind === 'added'
            ? 'added'
            : propertyDiff.kind === 'removed'
              ? 'removed'
              : 'modified',
        label: propertyDiff.key,
        location: {
          fieldKey: family.fieldKey,
          subKey: key,
          tab: family.tab,
        },
        next:
          propertyDiff.kind === 'removed'
            ? undefined
            : formatScalar(propertyDiff.next),
        previous:
          propertyDiff.kind === 'added'
            ? undefined
            : formatScalar(propertyDiff.previous),
        revertTarget: {
          fieldKey: family.fieldKey,
          itemKey: key,
          kind: 'array-item-property' as const,
          occurrenceIndex: nextOccurrenceIndex,
          propertyKey: propertyDiff.key,
        },
      }));

      return {
        children,
        id: `${family.fieldKey}:${key}${suffix}:modify`,
        kind: 'modified' as const,
        label: family.buildLabel(next),
        location: { fieldKey: family.fieldKey, subKey: key, tab: family.tab },
        revertTarget: {
          fieldKey: family.fieldKey,
          itemKey: key,
          kind: 'array-item' as const,
          occurrenceIndex: nextOccurrenceIndex,
        },
      };
    }),
  ];
};

const MEMBER_PROPERTY_PREFIX = 'member:';

const OPTIONS_TAB: EditorTab = 'options';

const CHANGE_KIND_BY_PROPERTY: Record<
  'added' | 'modified' | 'removed',
  ChangeKind
> = {
  added: 'added',
  modified: 'modified',
  removed: 'removed',
};

const displayName = (name: string): string =>
  name === '' ? '(nameless)' : name;

const describeOption = (option: OptionObject): string => {
  const type = typeof option.type === 'string' ? option.type : 'unknown';
  return `${displayName(getOptionName(option))} (${type})`;
};

const buildContainerLabels = (
  normalized: NormalizedOptions,
): Map<OptionId, string> => {
  const labels = new Map<OptionId, string>();

  normalized.containers.forEach((container) => {
    container.memberIds.forEach((id) => labels.set(id, container.label));
  });

  return labels;
};

const namedContainerLabels = (normalized: NormalizedOptions): Set<string> =>
  new Set(
    normalized.containers
      .filter((container) => !container.isUngrouped)
      .map((container) => container.label),
  );

const survivingContainerLabels = (
  pristine: NormalizedOptions,
  draft: NormalizedOptions,
): Set<string> => {
  const draftNamed = namedContainerLabels(draft);
  const shared = [...namedContainerLabels(pristine)].filter((label) =>
    draftNamed.has(label),
  );

  return new Set([UNGROUPED_LABEL, ...shared]);
};

const buildOptionPropertyChildren = (
  pristineOption: OptionObject,
  draftOption: OptionObject,
  name: string,
  occurrence: number,
  draftOccurrence: number,
): ChangeProperty[] =>
  diffObjectProperties(pristineOption, draftOption, ['name']).map(
    (propertyDiff) => ({
      id: `params:${name}#${occurrence}:${propertyDiff.key}`,
      kind: CHANGE_KIND_BY_PROPERTY[propertyDiff.kind],
      label: propertyDiff.key,
      location: {
        fieldKey: 'params',
        occurrenceIndex: draftOccurrence,
        subKey: name,
        tab: OPTIONS_TAB,
      },
      next:
        propertyDiff.kind === 'removed'
          ? undefined
          : formatScalar(propertyDiff.next),
      previous:
        propertyDiff.kind === 'added'
          ? undefined
          : formatScalar(propertyDiff.previous),
      revertTarget: {
        fieldKey: 'params',
        itemKey: name,
        kind: 'array-item-property' as const,
        occurrenceIndex: occurrence,
        propertyKey: propertyDiff.key,
      },
    }),
  );

const buildAddedOptionItem = (
  draft: NormalizedOptions,
  id: OptionId,
): ChangeItem => {
  const option = draft.optionsById.get(id) ?? {};
  const name = getOptionName(option);

  return {
    id: `params:add:${draft.paramOrder.indexOf(id)}`,
    kind: 'added',
    label: describeOption(option),
    location: {
      fieldKey: 'params',
      occurrenceIndex: occurrenceOf(draft, id),
      subKey: name,
      tab: OPTIONS_TAB,
    },
    revertTarget: {
      fieldKey: 'params',
      itemKey: name,
      kind: 'array-item',
      occurrenceIndex: occurrenceOf(draft, id),
    },
  };
};

const buildRemovedOptionItem = (
  pristine: NormalizedOptions,
  id: OptionId,
): ChangeItem => {
  const option = pristine.optionsById.get(id) ?? {};
  const name = getOptionName(option);

  return {
    id: `params:remove:${pristine.paramOrder.indexOf(id)}`,
    kind: 'removed',
    label: describeOption(option),
    location: {
      fieldKey: 'params',
      occurrenceIndex: occurrenceOf(pristine, id),
      subKey: name,
      tab: OPTIONS_TAB,
    },
    revertTarget: {
      fieldKey: 'params',
      itemKey: name,
      kind: 'array-item',
      occurrenceIndex: occurrenceOf(pristine, id),
    },
  };
};

const buildModifiedOptionItem = (
  pristine: NormalizedOptions,
  draft: NormalizedOptions,
  pristineId: OptionId,
  draftId: OptionId,
): ChangeItem[] => {
  const pristineOption = pristine.optionsById.get(pristineId) ?? {};
  const draftOption = draft.optionsById.get(draftId) ?? {};
  const name = getOptionName(pristineOption);
  const occurrence = occurrenceOf(pristine, pristineId);
  const draftOccurrence = occurrenceOf(draft, draftId);
  const children = buildOptionPropertyChildren(
    pristineOption,
    draftOption,
    name,
    occurrence,
    draftOccurrence,
  );

  if (children.length === 0) {
    return [];
  }

  return [
    {
      children,
      id: `params:modify:${pristine.paramOrder.indexOf(pristineId)}`,
      kind: 'modified',
      label: displayName(name),
      location: {
        fieldKey: 'params',
        occurrenceIndex: draftOccurrence,
        subKey: name,
        tab: OPTIONS_TAB,
      },
      revertTarget: {
        fieldKey: 'params',
        itemKey: name,
        kind: 'array-item',
        occurrenceIndex: occurrence,
      },
    },
  ];
};

const buildMovedOptionItem = (
  pristine: NormalizedOptions,
  draft: NormalizedOptions,
  pristineId: OptionId,
  draftId: OptionId,
  surviving: Set<string>,
  pristineLabels: Map<OptionId, string>,
  draftLabels: Map<OptionId, string>,
): ChangeItem[] => {
  const source = pristineLabels.get(pristineId) ?? UNGROUPED_LABEL;
  const target = draftLabels.get(draftId) ?? UNGROUPED_LABEL;

  if (source === target) {
    return [];
  }

  if (!surviving.has(source) || !surviving.has(target)) {
    return [];
  }

  const name = getOptionName(draft.optionsById.get(draftId) ?? {});
  const category = target === UNGROUPED_LABEL ? source : target;

  return [
    {
      id: `params:move:${pristine.paramOrder.indexOf(pristineId)}`,
      kind: 'moved',
      label: `${displayName(name)} · ${source} → ${target}`,
      location: {
        fieldKey: 'optionsCategories',
        subKey: category,
        tab: OPTIONS_TAB,
      },
      revertTarget: {
        fieldKey: 'optionsCategories',
        itemKey: category,
        kind: 'array-item-property',
        propertyKey: `${MEMBER_PROPERTY_PREFIX}${name}`,
      },
    },
  ];
};

const collectNamedMemberIds = (
  normalized: NormalizedOptions,
): Set<OptionId> => {
  const named = new Set<OptionId>();

  normalized.containers.forEach((container) => {
    if (!container.isUngrouped) {
      container.memberIds.forEach((id) => named.add(id));
    }
  });

  return named;
};

interface ReorderItemInput {
  fieldKey: 'params' | 'optionsCategories';
  idBase: string;
  label: string;
  movers: OrderMover[];
  nameOf: (key: string) => string;
  perMoverRevertTarget: (mover: OrderMover) => RevertTarget;
  revertTarget: RevertTarget;
  subKey?: string;
}

const buildReorderItem = ({
  fieldKey,
  idBase,
  label,
  movers,
  nameOf,
  perMoverRevertTarget,
  revertTarget,
  subKey,
}: ReorderItemInput): ChangeItem => {
  const location = { fieldKey, subKey, tab: OPTIONS_TAB };

  return {
    children: movers.map((mover) => ({
      id: `${idBase}:${mover.key}`,
      kind: 'reordered' as const,
      label: nameOf(mover.key),
      location,
      next: String(mover.nextPosition),
      previous: String(mover.previousPosition),
      revertTarget: perMoverRevertTarget(mover),
    })),
    id: idBase,
    kind: 'reordered',
    label,
    location,
    revertTarget,
  };
};

const buildCategoryMemberReorders = (
  pristine: NormalizedOptions,
  draft: NormalizedOptions,
  correspondence: DraftCorrespondence,
): ChangeItem[] => {
  const surviving = survivingContainerLabels(pristine, draft);
  const optionName = (id: OptionId): string =>
    displayName(getOptionName(pristine.optionsById.get(id) ?? {}));

  return draft.containers
    .filter(
      (container) => !container.isUngrouped && surviving.has(container.label),
    )
    .flatMap((draftContainer) => {
      const pristineContainer = pristine.containers.find(
        (container) =>
          !container.isUngrouped && container.label === draftContainer.label,
      );

      if (!pristineContainer) {
        return [];
      }

      const pristineMembers = new Set(pristineContainer.memberIds);
      const draftSeq = draftContainer.memberIds
        .map((draftId) => correspondence.survivors.get(draftId))
        .filter(
          (pristineId): pristineId is OptionId =>
            pristineId !== undefined && pristineMembers.has(pristineId),
        );
      const present = new Set(draftSeq);
      const pristineSeq = pristineContainer.memberIds.filter((id) =>
        present.has(id),
      );

      const movers = computeDisplacedOrder(pristineSeq, draftSeq);

      if (movers.length === 0) {
        return [];
      }

      return [
        buildReorderItem({
          fieldKey: 'optionsCategories',
          idBase: `optionsCategories:${draftContainer.label}:reorder`,
          label: `category · ${draftContainer.label} · reordered`,
          movers,
          nameOf: optionName,
          perMoverRevertTarget: (mover) => ({
            fieldKey: 'optionsCategories',
            itemKey: draftContainer.label,
            kind: 'reorder-members',
            memberKey: getOptionName(pristine.optionsById.get(mover.key) ?? {}),
            occurrenceIndex: occurrenceOf(pristine, mover.key),
          }),
          revertTarget: {
            fieldKey: 'optionsCategories',
            itemKey: draftContainer.label,
            kind: 'reorder-members',
          },
          subKey: draftContainer.label,
        }),
      ];
    });
};

const buildUngroupedReorder = (
  pristine: NormalizedOptions,
  draft: NormalizedOptions,
  correspondence: DraftCorrespondence,
): ChangeItem[] => {
  const draftNamed = collectNamedMemberIds(draft);
  const draftSeq = draft.paramOrder
    .filter((id) => !draftNamed.has(id))
    .map((id) => correspondence.survivors.get(id))
    .filter((pristineId): pristineId is OptionId => pristineId !== undefined);

  const pristineGlobalIndex = new Map(
    pristine.paramOrder.map((id, index) => [id, index]),
  );
  const pristineSeq = [...draftSeq].sort(
    (left, right) =>
      (pristineGlobalIndex.get(left) ?? 0) -
      (pristineGlobalIndex.get(right) ?? 0),
  );

  const movers = computeDisplacedOrder(pristineSeq, draftSeq);

  if (movers.length === 0) {
    return [];
  }

  return [
    buildReorderItem({
      fieldKey: 'params',
      idBase: 'params:ungrouped:reorder',
      label: `${UNGROUPED_LABEL} · reordered`,
      movers,
      nameOf: (id) =>
        displayName(getOptionName(pristine.optionsById.get(id) ?? {})),
      perMoverRevertTarget: (mover) => ({
        fieldKey: 'params',
        itemKey: getOptionName(pristine.optionsById.get(mover.key) ?? {}),
        kind: 'reorder-ungrouped',
        occurrenceIndex: occurrenceOf(pristine, mover.key),
      }),
      revertTarget: { fieldKey: 'params', kind: 'reorder-ungrouped' },
    }),
  ];
};

const buildCategoryListReorder = (
  pristine: NormalizedOptions,
  draft: NormalizedOptions,
): ChangeItem[] => {
  const surviving = survivingContainerLabels(pristine, draft);
  const namedLabels = (normalized: NormalizedOptions): string[] =>
    normalized.containers
      .filter(
        (container) => !container.isUngrouped && surviving.has(container.label),
      )
      .map((container) => container.label);

  const movers = computeDisplacedOrder(
    namedLabels(pristine),
    namedLabels(draft),
  );

  if (movers.length === 0) {
    return [];
  }

  return [
    buildReorderItem({
      fieldKey: 'optionsCategories',
      idBase: 'optionsCategories:list:reorder',
      label: 'Categories · reordered',
      movers,
      nameOf: (label) => label,
      perMoverRevertTarget: (mover) => ({
        fieldKey: 'optionsCategories',
        itemKey: mover.key,
        kind: 'reorder-categories',
      }),
      revertTarget: {
        fieldKey: 'optionsCategories',
        kind: 'reorder-categories',
      },
    }),
  ];
};

const buildReorderItems = (
  pristine: NormalizedOptions,
  draft: NormalizedOptions,
  correspondence: DraftCorrespondence,
): ChangeItem[] => [
  ...buildCategoryMemberReorders(pristine, draft, correspondence),
  ...buildUngroupedReorder(pristine, draft, correspondence),
  ...buildCategoryListReorder(pristine, draft),
];

const buildOptionItems = (
  pristine: NormalizedOptions,
  draft: NormalizedOptions,
): ChangeItem[] => {
  const correspondence = matchPristineDraft(pristine, draft);
  const pristineLabels = buildContainerLabels(pristine);
  const draftLabels = buildContainerLabels(draft);
  const surviving = survivingContainerLabels(pristine, draft);
  const survivors = [...correspondence.survivors.entries()];

  return [
    ...correspondence.added.map((id) => buildAddedOptionItem(draft, id)),
    ...correspondence.removed.map((id) => buildRemovedOptionItem(pristine, id)),
    ...survivors.flatMap(([draftId, pristineId]) =>
      buildModifiedOptionItem(pristine, draft, pristineId, draftId),
    ),
    ...survivors.flatMap(([draftId, pristineId]) =>
      buildMovedOptionItem(
        pristine,
        draft,
        pristineId,
        draftId,
        surviving,
        pristineLabels,
        draftLabels,
      ),
    ),
  ];
};

const buildCategoryOtherChildren = (
  previous: WidgetOptionsCategory,
  next: WidgetOptionsCategory,
  key: string,
  occurrenceIndex: number,
  idSuffix: string,
): ChangeProperty[] =>
  diffObjectProperties(toRecord(previous), toRecord(next), [
    'label',
    'members',
  ]).map((propertyDiff) => ({
    id: `optionsCategories:${key}${idSuffix}:${propertyDiff.key}`,
    kind: CHANGE_KIND_BY_PROPERTY[propertyDiff.kind],
    label: propertyDiff.key,
    location: { fieldKey: 'optionsCategories', subKey: key, tab: OPTIONS_TAB },
    next:
      propertyDiff.kind === 'removed'
        ? undefined
        : formatScalar(propertyDiff.next),
    previous:
      propertyDiff.kind === 'added'
        ? undefined
        : formatScalar(propertyDiff.previous),
    revertTarget: {
      fieldKey: 'optionsCategories',
      itemKey: key,
      kind: 'array-item-property' as const,
      occurrenceIndex,
      propertyKey: propertyDiff.key,
    },
  }));

export const buildCategoryItems = (
  pristine: Widget,
  draft: Widget,
): ChangeItem[] => {
  const previousItems = parseJsonArray<WidgetOptionsCategory>(
    normalizeScalar(pristine.optionsCategories),
  );
  const nextItems = parseJsonArray<WidgetOptionsCategory>(
    normalizeScalar(draft.optionsCategories),
  );

  if (previousItems === null || nextItems === null) {
    return [];
  }

  const { added, modified, removed } = diffKeyedItemsIndexed(
    previousItems,
    nextItems,
    (category) => category.label,
  );
  const getCategoryKey = (category: WidgetOptionsCategory): string =>
    category.label;

  return [
    ...added.map(({ item: category, occurrenceIndex }) => {
      const suffix = buildOccurrenceSuffix(
        occurrenceIndex,
        countMatching(nextItems, category.label, getCategoryKey),
      );

      return {
        id: `optionsCategories:${category.label}${suffix}:add`,
        kind: 'added' as const,
        label: `category · ${category.label}`,
        location: {
          fieldKey: 'optionsCategories',
          subKey: category.label,
          tab: OPTIONS_TAB,
        },
        revertTarget: {
          fieldKey: 'optionsCategories' as const,
          itemKey: category.label,
          kind: 'array-item' as const,
          occurrenceIndex,
        },
      };
    }),
    ...removed.map(({ item: category, occurrenceIndex }) => {
      const suffix = buildOccurrenceSuffix(
        occurrenceIndex,
        countMatching(previousItems, category.label, getCategoryKey),
      );

      return {
        id: `optionsCategories:${category.label}${suffix}:remove`,
        kind: 'removed' as const,
        label: `category · ${category.label}`,
        location: {
          fieldKey: 'optionsCategories',
          subKey: category.label,
          tab: OPTIONS_TAB,
        },
        revertTarget: {
          fieldKey: 'optionsCategories' as const,
          itemKey: category.label,
          kind: 'array-item' as const,
          occurrenceIndex,
        },
      };
    }),
    ...modified.flatMap(({ key, next, nextOccurrenceIndex, previous }) => {
      const suffix = buildOccurrenceSuffix(
        nextOccurrenceIndex,
        countMatching(nextItems, key, getCategoryKey),
      );
      const children = buildCategoryOtherChildren(
        previous,
        next,
        key,
        nextOccurrenceIndex,
        suffix,
      );

      if (children.length === 0) {
        return [];
      }

      return [
        {
          children,
          id: `optionsCategories:${key}${suffix}:modify`,
          kind: 'modified' as const,
          label: `category · ${key}`,
          location: {
            fieldKey: 'optionsCategories' as const,
            subKey: key,
            tab: OPTIONS_TAB,
          },
          revertTarget: {
            fieldKey: 'optionsCategories' as const,
            itemKey: key,
            kind: 'array-item' as const,
            occurrenceIndex: nextOccurrenceIndex,
          },
        },
      ];
    }),
  ];
};

type OptionsFallbackVariant = 'formatting' | 'raw';

const buildOpaqueOptionsField = (
  pristine: Widget,
  draft: Widget,
  fieldKey: 'params' | 'optionsCategories',
  familyLabel: string,
  variant: OptionsFallbackVariant,
): ChangeItem[] =>
  normalizeScalar(pristine[fieldKey]) === normalizeScalar(draft[fieldKey])
    ? []
    : [
        {
          id: `${fieldKey}:opaque`,
          kind: 'modified',
          label: `${familyLabel} (${variant})`,
          location: { fieldKey, tab: OPTIONS_TAB },
          revertTarget: { fieldKey, kind: 'field' },
        },
      ];

const buildOptionsFallback = (
  pristine: Widget,
  draft: Widget,
  variant: OptionsFallbackVariant,
): ChangeItem[] => [
  ...buildOpaqueOptionsField(pristine, draft, 'params', 'Options', variant),
  ...buildOpaqueOptionsField(
    pristine,
    draft,
    'optionsCategories',
    'Options Categories',
    variant,
  ),
];

const buildOptionsGroupItems = (
  pristine: Widget,
  draft: Widget,
): ChangeItem[] => {
  const pristineN = normalize(pristine.params, pristine.optionsCategories);
  const draftN = normalize(draft.params, draft.optionsCategories);

  if (pristineN === null || draftN === null) {
    return buildOptionsFallback(pristine, draft, 'raw');
  }

  const correspondence = matchPristineDraft(pristineN, draftN);
  const items = [
    ...buildOptionItems(pristineN, draftN),
    ...buildCategoryItems(pristine, draft),
    ...buildReorderItems(pristineN, draftN, correspondence),
  ];

  if (items.length > 0) {
    return items;
  }

  return buildOptionsFallback(pristine, draft, 'formatting');
};

const buildRecordItems = (
  pristine: Widget,
  draft: Widget,
  fieldKey: keyof Widget,
  familyLabel: string,
  tab: EditorTab,
): ChangeItem[] => {
  const previousRecord = parseJsonObject<Record<string, unknown>>(
    normalizeScalar(pristine[fieldKey]),
  );
  const nextRecord = parseJsonObject<Record<string, unknown>>(
    normalizeScalar(draft[fieldKey]),
  );

  if (previousRecord === null || nextRecord === null) {
    return normalizeScalar(pristine[fieldKey]) ===
      normalizeScalar(draft[fieldKey])
      ? []
      : [
          {
            id: `${fieldKey}:opaque`,
            kind: 'modified',
            label: `${familyLabel} (raw)`,
            location: { fieldKey, tab },
            revertTarget: { fieldKey, kind: 'field' },
          },
        ];
  }

  const keys = new Set([
    ...Object.keys(previousRecord),
    ...Object.keys(nextRecord),
  ]);

  return [...keys].flatMap((key): ChangeItem[] => {
    const hasPrevious = Object.prototype.hasOwnProperty.call(
      previousRecord,
      key,
    );
    const hasNext = Object.prototype.hasOwnProperty.call(nextRecord, key);
    const location = { fieldKey, subKey: key, tab };

    if (hasPrevious && !hasNext) {
      return [
        {
          id: `${fieldKey}:${key}:remove`,
          kind: 'removed' as const,
          label: key,
          location,
          revertTarget: {
            fieldKey,
            kind: 'record-key' as const,
            recordKey: key,
          },
        },
      ];
    }

    if (!hasPrevious && hasNext) {
      return [
        {
          id: `${fieldKey}:${key}:add`,
          kind: 'added' as const,
          label: key,
          location,
          revertTarget: {
            fieldKey,
            kind: 'record-key' as const,
            recordKey: key,
          },
        },
      ];
    }

    if (
      JSON.stringify(previousRecord[key]) === JSON.stringify(nextRecord[key])
    ) {
      return [];
    }

    const previousValue = previousRecord[key];
    const nextValue = nextRecord[key];
    const isStructured =
      typeof previousValue === 'object' &&
      previousValue !== null &&
      typeof nextValue === 'object' &&
      nextValue !== null;

    if (!isStructured) {
      return [
        {
          id: `${fieldKey}:${key}:modify`,
          kind: 'modified' as const,
          label: key,
          location,
          next: formatScalar(nextValue),
          previous: formatScalar(previousValue),
          revertTarget: {
            fieldKey,
            kind: 'record-key' as const,
            recordKey: key,
          },
        },
      ];
    }

    const children: ChangeProperty[] = diffObjectProperties(
      toRecord(previousValue),
      toRecord(nextValue),
    ).map((propertyDiff) => ({
      id: `${fieldKey}:${key}:${propertyDiff.key}`,
      kind:
        propertyDiff.kind === 'added'
          ? ('added' as const)
          : propertyDiff.kind === 'removed'
            ? ('removed' as const)
            : ('modified' as const),
      label: propertyDiff.key,
      location,
      next:
        propertyDiff.kind === 'removed'
          ? undefined
          : formatScalar(propertyDiff.next),
      previous:
        propertyDiff.kind === 'added'
          ? undefined
          : formatScalar(propertyDiff.previous),
      revertTarget: {
        fieldKey,
        kind: 'record-key-property' as const,
        propertyKey: propertyDiff.key,
        recordKey: key,
      },
    }));

    return [
      {
        children,
        id: `${fieldKey}:${key}:modify`,
        kind: 'modified' as const,
        label: key,
        location,
        revertTarget: { fieldKey, kind: 'record-key' as const, recordKey: key },
      },
    ];
  });
};

const buildTriggerItems = (pristine: Widget, draft: Widget): ChangeItem[] => {
  const previousItems = parseJsonArray<string>(
    normalizeScalar(pristine.triggers),
  );
  const nextItems = parseJsonArray<string>(normalizeScalar(draft.triggers));

  if (previousItems === null || nextItems === null) {
    return buildOpaqueFieldItem(
      pristine,
      draft,
      'triggers',
      'Triggers',
      'data',
    );
  }

  const getTriggerKey = (value: string): string => value;
  const { added, removed } = diffKeyedItemsIndexed(
    previousItems,
    nextItems,
    getTriggerKey,
  );

  return [
    ...added.map(({ item: value, occurrenceIndex }) => {
      const suffix = buildOccurrenceSuffix(
        occurrenceIndex,
        countMatching(nextItems, value, getTriggerKey),
      );

      return {
        id: `triggers:${value}${suffix}:add`,
        kind: 'added' as const,
        label: value,
        location: {
          fieldKey: 'triggers',
          subKey: value,
          tab: 'data' as const,
        },
        revertTarget: {
          fieldKey: 'triggers' as const,
          itemKey: value,
          kind: 'array-item' as const,
          occurrenceIndex,
        },
      };
    }),
    ...removed.map(({ item: value, occurrenceIndex }) => {
      const suffix = buildOccurrenceSuffix(
        occurrenceIndex,
        countMatching(previousItems, value, getTriggerKey),
      );

      return {
        id: `triggers:${value}${suffix}:remove`,
        kind: 'removed' as const,
        label: value,
        location: {
          fieldKey: 'triggers',
          subKey: value,
          tab: 'data' as const,
        },
        revertTarget: {
          fieldKey: 'triggers' as const,
          itemKey: value,
          kind: 'array-item' as const,
          occurrenceIndex,
        },
      };
    }),
  ];
};

const buildOpaqueFieldItem = (
  pristine: Widget,
  draft: Widget,
  fieldKey: keyof Widget,
  familyLabel: string,
  tab: EditorTab,
): ChangeItem[] =>
  normalizeScalar(pristine[fieldKey]) === normalizeScalar(draft[fieldKey])
    ? []
    : [
        {
          id: `${fieldKey}:modify`,
          kind: 'modified',
          label: familyLabel,
          location: { fieldKey, tab },
          revertTarget: { fieldKey, kind: 'field' },
        },
      ];

const buildAggregate = (
  entryKinds: ChangeKind[],
): { aggregateKinds: ChangeKind[] } => {
  const order: ChangeKind[] = [
    'modified',
    'added',
    'removed',
    'moved',
    'reordered',
  ];
  const present = new Set(entryKinds);
  return { aggregateKinds: order.filter((kind) => present.has(kind)) };
};

const buildGroup = (
  tab: EditorTab,
  items: ChangeItem[],
  codeHunks: ChangeHunk[] = [],
): ChangeGroup => ({
  ...buildAggregate([
    ...items.map((item) => item.kind),
    ...codeHunks.map((hunk) => hunk.kind),
  ]),
  codeHunks,
  count: items.length + codeHunks.length,
  errorCount: 0,
  items,
  tab,
  warningCount: 0,
});

export const computeChangeTree = (
  pristine: Widget,
  draft: Widget,
): ChangeGroup[] => {
  const metadataItems = buildMetadataItems(pristine, draft);
  const metadataHunks = buildFieldHunks(pristine, draft, {
    fieldKey: 'metadata',
    label: 'Metadata',
    tab: 'metadata',
  });
  const codeHunks = [
    ...buildFieldHunks(pristine, draft, {
      fieldKey: 'jsx',
      label: 'JSX',
      tab: 'code',
    }),
    ...buildFieldHunks(pristine, draft, {
      fieldKey: 'jss',
      label: 'JSS',
      tab: 'code',
    }),
  ];

  const optionsItems = buildOptionsGroupItems(pristine, draft);

  const triggerItems = buildTriggerItems(pristine, draft);
  const dependencyItems = buildKeyedArrayItems<DependencySpec>(
    pristine,
    draft,
    {
      buildLabel: (dependency) => dependency.package,
      describeAdded: (dependency) => dependency.package,
      describeRemoved: (dependency) => dependency.package,
      familyLabel: 'Dependencies',
      fieldKey: 'dependencies',
      getKey: (dependency) => dependency.package,
      propertyExcludeKeys: ['package'],
      tab: 'code',
    },
  );
  const pageVariableItems = buildRecordItems(
    pristine,
    draft,
    'pagevariables',
    'Page Variables',
    'data',
  );

  const prefabHunks = buildFieldHunks(pristine, draft, {
    fieldKey: 'prefab',
    label: 'Prefab',
    tab: 'prefab',
  });
  const exampleHunks = buildFieldHunks(pristine, draft, {
    fieldKey: 'example',
    label: 'Example',
    tab: 'example',
  });

  const groups: ChangeGroup[] = [
    buildGroup('metadata', metadataItems, metadataHunks),
    buildGroup('code', dependencyItems, codeHunks),
    buildGroup('options', optionsItems),
    buildGroup('data', [...triggerItems, ...pageVariableItems]),
    buildGroup('prefab', [], prefabHunks),
    buildGroup('example', [], exampleHunks),
  ];

  const hasAnyChange = groups.some(
    (group) => group.count > 0 || group.codeHunks.length > 0,
  );

  if (!hasAnyChange && JSON.stringify(pristine) !== JSON.stringify(draft)) {
    return groups.map((group) =>
      group.tab === 'code'
        ? buildGroup('code', [
            {
              id: 'other',
              kind: 'modified',
              label: 'Other changes',
              location: { fieldKey: 'other', tab: 'code' },
            },
          ])
        : group,
    );
  }

  return groups;
};

export interface ChangeTreeIssue {
  kind: 'error' | 'warning';
  location: ChangeLocation;
}

const matchesField = (
  location: ChangeLocation,
  issue: ChangeTreeIssue,
): boolean =>
  issue.location.tab === location.tab &&
  issue.location.fieldKey === location.fieldKey;

const matchesNode = (
  location: ChangeLocation,
  issue: ChangeTreeIssue,
): boolean =>
  matchesField(location, issue) &&
  (issue.location.subKey === undefined ||
    issue.location.subKey === location.subKey);

const hasIssueKind = (
  location: ChangeLocation,
  issues: ChangeTreeIssue[],
  kind: ChangeTreeIssue['kind'],
): boolean =>
  issues.some((issue) => issue.kind === kind && matchesNode(location, issue));

const annotateItem = (
  item: ChangeItem,
  issues: ChangeTreeIssue[],
): ChangeItem => ({
  ...item,
  hasError: hasIssueKind(item.location, issues, 'error') || undefined,
  hasWarning: hasIssueKind(item.location, issues, 'warning') || undefined,
});

const annotateHunk = (
  hunk: ChangeHunk,
  issues: ChangeTreeIssue[],
): ChangeHunk => ({
  ...hunk,
  hasError: hasIssueKind(hunk.location, issues, 'error') || undefined,
});

export const annotateChangeTree = (
  groups: ChangeGroup[],
  issues: ChangeTreeIssue[],
): ChangeGroup[] =>
  groups.map((group) => {
    const items = group.items.map((item) => annotateItem(item, issues));
    const codeHunks = group.codeHunks.map((hunk) => annotateHunk(hunk, issues));

    return {
      ...group,
      codeHunks,
      errorCount: issues.filter(
        (issue) => issue.kind === 'error' && issue.location.tab === group.tab,
      ).length,
      items,
      warningCount: issues.filter(
        (issue) => issue.kind === 'warning' && issue.location.tab === group.tab,
      ).length,
    };
  });
