import {
  findOptionIdByOccurrence,
  getOptionMembership,
  getOptionName,
  isSameContent,
  matchPristineDraft,
  normalize,
  removeOption,
  reorderCategory,
  reorderOptionInContainer,
  restoreOption,
  restoreOptionMembership,
  serialize,
  swapCategory,
  swapOptionInContainer,
  updateOptionContent,
  updateOptionProperty,
  type DraftCorrespondence,
  type NormalizedOptions,
  type OptionId,
  type PristineSource,
} from '@/lib/options/normalizedOptions';
import { parseJsonArray, parseJsonObject } from '@/lib/json/parseJson';
import type { Widget } from '@/shared';
import { diffLines, revertLineHunk } from './lineDiff';
import { findNthMatch, findNthMatchIndex, removeNthMatch } from './occurrence';
import type { RevertTarget } from './types';

const MEMBER_PROPERTY_PREFIX = 'member:';

const normalizeScalar = (value: unknown): string => String(value ?? '');

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const getItemKey = (item: unknown, fieldKey: keyof Widget): string => {
  if (fieldKey === 'triggers') return String(item);
  if (fieldKey === 'optionsCategories' && isRecord(item)) {
    return String(item.label ?? '');
  }
  if (fieldKey === 'dependencies' && isRecord(item)) {
    return String(item.package ?? '');
  }
  return '';
};

const insertAtIndex = <Item>(
  items: Item[],
  index: number,
  item: Item,
): Item[] => {
  const insertIndex = Math.min(Math.max(index, 0), items.length);
  return [...items.slice(0, insertIndex), item, ...items.slice(insertIndex)];
};

const restoreKeyOrder = <Value>(
  keyOrder: string[],
  currentRecord: Record<string, Value>,
  restoredKey: string,
  restoredValue: Value,
): Record<string, Value> => {
  const orderedKeys = keyOrder.includes(restoredKey)
    ? keyOrder
    : [...keyOrder, restoredKey];

  const ordered = orderedKeys.reduce<Record<string, Value>>((record, key) => {
    if (key === restoredKey) return { ...record, [key]: restoredValue };
    if (!(key in currentRecord)) return record;
    return { ...record, [key]: currentRecord[key] };
  }, {});

  return Object.keys(currentRecord).reduce(
    (record, key) =>
      key in record ? record : { ...record, [key]: currentRecord[key] },
    ordered,
  );
};

const revertCodeHunk = (
  pristine: Widget,
  draft: Widget,
  target: Extract<RevertTarget, { kind: 'code-hunk' }>,
): string => {
  const ops = diffLines(
    normalizeScalar(pristine[target.fieldKey]),
    normalizeScalar(draft[target.fieldKey]),
  );

  return revertLineHunk(ops, {
    endOpIndex: target.hunkEndOpIndex,
    startOpIndex: target.hunkStartOpIndex,
  });
};

const revertArrayItem = (
  pristine: Widget,
  draft: Widget,
  target: Extract<RevertTarget, { kind: 'array-item' }>,
): string | undefined => {
  const previousItems = parseJsonArray<unknown>(
    normalizeScalar(pristine[target.fieldKey]),
  );
  const nextItems = parseJsonArray<unknown>(
    normalizeScalar(draft[target.fieldKey]),
  );

  if (!previousItems || !nextItems) return undefined;

  const occurrenceIndex = target.occurrenceIndex ?? 0;
  const matchesKey = (item: unknown): boolean =>
    getItemKey(item, target.fieldKey) === target.itemKey;

  const previousItem = findNthMatch(previousItems, matchesKey, occurrenceIndex);
  const nextItemIndex = findNthMatchIndex(
    nextItems,
    matchesKey,
    occurrenceIndex,
  );

  if (previousItem === undefined) {
    return JSON.stringify(
      removeNthMatch(nextItems, matchesKey, occurrenceIndex),
      null,
      2,
    );
  }

  if (nextItemIndex === -1) {
    const previousIndex = previousItems.indexOf(previousItem);
    return JSON.stringify(
      insertAtIndex(nextItems, previousIndex, previousItem),
      null,
      2,
    );
  }

  const restored = [...nextItems];
  restored[nextItemIndex] = previousItem;
  return JSON.stringify(restored, null, 2);
};

const revertArrayItemProperty = (
  pristine: Widget,
  draft: Widget,
  target: Extract<RevertTarget, { kind: 'array-item-property' }>,
): string | undefined => {
  const previousItems = parseJsonArray<Record<string, unknown>>(
    normalizeScalar(pristine[target.fieldKey]),
  );
  const nextItems = parseJsonArray<Record<string, unknown>>(
    normalizeScalar(draft[target.fieldKey]),
  );

  if (!previousItems || !nextItems) return undefined;

  const occurrenceIndex = target.occurrenceIndex ?? 0;
  const matchesKey = (item: Record<string, unknown>): boolean =>
    getItemKey(item, target.fieldKey) === target.itemKey;

  const previousItem = findNthMatch(previousItems, matchesKey, occurrenceIndex);
  const nextItemIndex = findNthMatchIndex(
    nextItems,
    matchesKey,
    occurrenceIndex,
  );

  if (!previousItem || nextItemIndex === -1) return undefined;

  const restored = [...nextItems];

  restored[nextItemIndex] = restoreKeyOrder(
    Object.keys(previousItem),
    nextItems[nextItemIndex],
    target.propertyKey,
    previousItem[target.propertyKey],
  );

  return JSON.stringify(restored, null, 2);
};

const revertRecordKey = (
  pristine: Widget,
  draft: Widget,
  target: Extract<RevertTarget, { kind: 'record-key' }>,
): string | undefined => {
  const previousRecord = parseJsonObject<unknown>(
    normalizeScalar(pristine[target.fieldKey]),
  );
  const nextRecord = parseJsonObject<unknown>(
    normalizeScalar(draft[target.fieldKey]),
  );

  if (!previousRecord || !nextRecord) return undefined;

  const hasPrevious = Object.prototype.hasOwnProperty.call(
    previousRecord,
    target.recordKey,
  );

  if (hasPrevious) {
    return JSON.stringify(
      restoreKeyOrder(
        Object.keys(previousRecord),
        nextRecord,
        target.recordKey,
        previousRecord[target.recordKey],
      ),
      null,
      2,
    );
  }

  const next = { ...nextRecord };
  delete next[target.recordKey];
  return JSON.stringify(next, null, 2);
};

const revertRecordKeyProperty = (
  pristine: Widget,
  draft: Widget,
  target: Extract<RevertTarget, { kind: 'record-key-property' }>,
): string | undefined => {
  const previousRecord = parseJsonObject<Record<string, unknown>>(
    normalizeScalar(pristine[target.fieldKey]),
  );
  const nextRecord = parseJsonObject<Record<string, unknown>>(
    normalizeScalar(draft[target.fieldKey]),
  );

  if (!previousRecord || !nextRecord) return undefined;
  if (!(target.recordKey in previousRecord)) return undefined;
  if (!(target.recordKey in nextRecord)) return undefined;

  return JSON.stringify(
    {
      ...nextRecord,
      [target.recordKey]: {
        ...nextRecord[target.recordKey],
        [target.propertyKey]:
          previousRecord[target.recordKey][target.propertyKey],
      },
    },
    null,
    2,
  );
};

const optionsSource = (pristine: Widget): PristineSource => ({
  pristineCategoriesJson: normalizeScalar(pristine.optionsCategories),
  pristineParamsJson: normalizeScalar(pristine.params),
});

const findSurvivorDraftId = (
  correspondence: DraftCorrespondence,
  pristineId: OptionId,
): OptionId | null => {
  const match = [...correspondence.survivors.entries()].find(
    ([, mappedId]) => mappedId === pristineId,
  );

  return match ? match[0] : null;
};

const normalizeWidgetOptions = (widget: Widget): NormalizedOptions | null =>
  normalize(
    normalizeScalar(widget.params),
    normalizeScalar(widget.optionsCategories),
  );

const revertParamsTarget = (
  pristine: Widget,
  draft: Widget,
  itemKey: string,
  occurrence: number,
  propertyKey?: string,
): string | undefined => {
  const pristineN = normalizeWidgetOptions(pristine);
  const draftN = normalizeWidgetOptions(draft);

  if (!pristineN || !draftN) return undefined;

  const correspondence = matchPristineDraft(pristineN, draftN);
  const pristineId = findOptionIdByOccurrence(pristineN, itemKey, occurrence);

  if (pristineId !== null) {
    const survivorDraftId = findSurvivorDraftId(correspondence, pristineId);
    const option = pristineN.optionsById.get(pristineId) ?? {};
    const { label, memberIndex } = getOptionMembership(pristineN, pristineId);

    const restoreWholeOrProperty = (id: OptionId): NormalizedOptions =>
      propertyKey !== undefined
        ? updateOptionProperty({ id, normalized: draftN, option, propertyKey })
        : updateOptionContent({ id, normalized: draftN, option });

    const revertedN =
      survivorDraftId !== null
        ? restoreWholeOrProperty(survivorDraftId)
        : restoreOption({
            memberIndex,
            normalized: draftN,
            option,
            paramIndex: pristineN.paramOrder.indexOf(pristineId),
            targetLabel: label,
          });

    return serialize(revertedN, optionsSource(pristine)).paramsJson;
  }

  const draftId = findOptionIdByOccurrence(draftN, itemKey, occurrence);
  if (draftId === null) return undefined;

  return serialize(removeOption(draftN, draftId), optionsSource(pristine))
    .paramsJson;
};

const revertOptionsMove = (
  pristine: Widget,
  draft: Widget,
  name: string,
): string | undefined => {
  const pristineN = normalizeWidgetOptions(pristine);
  const draftN = normalizeWidgetOptions(draft);

  if (!pristineN || !draftN) return undefined;

  const correspondence = matchPristineDraft(pristineN, draftN);
  const moved = [...correspondence.survivors.entries()].find(
    ([draftId, pristineId]) =>
      getOptionName(draftN.optionsById.get(draftId) ?? {}) === name &&
      getOptionMembership(pristineN, pristineId).label !==
        getOptionMembership(draftN, draftId).label,
  );

  if (!moved) return undefined;

  const [draftId, pristineId] = moved;
  const { label, memberIndex } = getOptionMembership(pristineN, pristineId);
  const revertedN = restoreOptionMembership({
    id: draftId,
    memberIndex,
    normalized: draftN,
    targetLabel: label,
  });

  return serialize(revertedN, optionsSource(pristine)).categoriesJson;
};

const snapToPristine = (
  pristineJson: string,
  revertedJson: string | undefined,
): string | undefined => {
  if (revertedJson === undefined) return undefined;

  const pristineItems = parseJsonArray<unknown>(pristineJson);
  const revertedItems = parseJsonArray<unknown>(revertedJson);

  if (
    pristineItems &&
    revertedItems &&
    isSameContent(revertedItems, pristineItems)
  ) {
    return pristineJson;
  }

  return revertedJson;
};

const revertCategoryTarget = (
  pristine: Widget,
  draft: Widget,
  target: Extract<RevertTarget, { kind: 'array-item' | 'array-item-property' }>,
): string | undefined => {
  if (
    target.kind === 'array-item-property' &&
    target.propertyKey.startsWith(MEMBER_PROPERTY_PREFIX)
  ) {
    return revertOptionsMove(
      pristine,
      draft,
      target.propertyKey.slice(MEMBER_PROPERTY_PREFIX.length),
    );
  }

  const reverted =
    target.kind === 'array-item'
      ? revertArrayItem(pristine, draft, target)
      : revertArrayItemProperty(pristine, draft, target);

  return snapToPristine(normalizeScalar(pristine.optionsCategories), reverted);
};

const restoreSurvivorOrder = <Value>(
  current: Value[],
  desiredSurvivors: Value[],
  isSurvivor: (value: Value) => boolean,
): Value[] => {
  const queue = [...desiredSurvivors];

  return current.map((value) =>
    isSurvivor(value) ? (queue.shift() ?? value) : value,
  );
};

const reorderMembersToOrder = (
  normalized: NormalizedOptions,
  orderedIds: OptionId[],
): NormalizedOptions =>
  orderedIds.reduce(
    (current, id, index) =>
      reorderOptionInContainer({ id, normalized: current, targetIndex: index }),
    normalized,
  );

const invertSurvivors = (
  correspondence: DraftCorrespondence,
): Map<OptionId, OptionId> => {
  const pristineToDraft = new Map<OptionId, OptionId>();
  correspondence.survivors.forEach((pristineId, draftId) =>
    pristineToDraft.set(pristineId, draftId),
  );

  return pristineToDraft;
};

const revertMembersReorder = (
  pristine: Widget,
  draft: Widget,
  label: string,
): string | undefined => {
  const pristineN = normalizeWidgetOptions(pristine);
  const draftN = normalizeWidgetOptions(draft);

  if (!pristineN || !draftN) return undefined;

  const correspondence = matchPristineDraft(pristineN, draftN);
  const pristineToDraft = invertSurvivors(correspondence);

  const isNamed = (
    container: NormalizedOptions['containers'][number],
  ): boolean => !container.isUngrouped && container.label === label;
  const draftContainer = draftN.containers.find(isNamed);
  const pristineContainer = pristineN.containers.find(isNamed);

  if (!draftContainer || !pristineContainer) return undefined;

  const pristineMembers = new Set(pristineContainer.memberIds);
  const currentIds = draftContainer.memberIds;
  const currentSet = new Set(currentIds);
  const isSurvivor = (draftId: OptionId): boolean => {
    const pristineId = correspondence.survivors.get(draftId);

    return pristineId !== undefined && pristineMembers.has(pristineId);
  };

  const desired = pristineContainer.memberIds
    .map((pristineId) => pristineToDraft.get(pristineId))
    .filter(
      (draftId): draftId is OptionId =>
        draftId !== undefined && currentSet.has(draftId) && isSurvivor(draftId),
    );

  const newMemberIds = restoreSurvivorOrder(currentIds, desired, isSurvivor);
  const revertedN = reorderMembersToOrder(draftN, newMemberIds);

  return serialize(revertedN, optionsSource(pristine)).categoriesJson;
};

const revertUngroupedReorder = (
  pristine: Widget,
  draft: Widget,
): string | undefined => {
  const pristineN = normalizeWidgetOptions(pristine);
  const draftN = normalizeWidgetOptions(draft);

  if (!pristineN || !draftN) return undefined;

  const correspondence = matchPristineDraft(pristineN, draftN);
  const isSurvivor = (draftId: OptionId): boolean =>
    correspondence.survivors.has(draftId);

  const pristineGlobalIndex = new Map(
    pristineN.paramOrder.map((id, index) => [id, index]),
  );
  const desired = draftN.paramOrder.filter(isSurvivor).sort((left, right) => {
    const leftIndex = pristineGlobalIndex.get(
      correspondence.survivors.get(left) ?? '',
    );
    const rightIndex = pristineGlobalIndex.get(
      correspondence.survivors.get(right) ?? '',
    );

    return (leftIndex ?? 0) - (rightIndex ?? 0);
  });

  const paramOrder = restoreSurvivorOrder(
    draftN.paramOrder,
    desired,
    isSurvivor,
  );
  const revertedN = { ...draftN, paramOrder };

  return serialize(revertedN, optionsSource(pristine)).paramsJson;
};

const revertCategoriesReorder = (
  pristine: Widget,
  draft: Widget,
): string | undefined => {
  const pristineN = normalizeWidgetOptions(pristine);
  const draftN = normalizeWidgetOptions(draft);

  if (!pristineN || !draftN) return undefined;

  const namedLabels = (normalized: NormalizedOptions): string[] =>
    normalized.containers
      .filter((container) => !container.isUngrouped)
      .map((container) => container.label);

  const currentLabels = namedLabels(draftN);
  const pristineSet = new Set(namedLabels(pristineN));
  const currentSet = new Set(currentLabels);
  const isSurvivor = (label: string): boolean => pristineSet.has(label);
  const desired = namedLabels(pristineN).filter((label) =>
    currentSet.has(label),
  );

  const newLabels = restoreSurvivorOrder(currentLabels, desired, isSurvivor);
  const revertedN = newLabels.reduce(
    (current, label, index) =>
      reorderCategory({ label, normalized: current, targetIndex: index }),
    draftN,
  );

  return serialize(revertedN, optionsSource(pristine)).categoriesJson;
};

const swapOptionToPristineIndex = (
  pristine: Widget,
  draft: Widget,
  itemKey: string,
  occurrence: number,
  isTargetContainer: (
    container: NormalizedOptions['containers'][number],
  ) => boolean,
): NormalizedOptions | undefined => {
  const pristineN = normalizeWidgetOptions(pristine);
  const draftN = normalizeWidgetOptions(draft);

  if (!pristineN || !draftN) return undefined;

  const pristineId = findOptionIdByOccurrence(pristineN, itemKey, occurrence);
  if (pristineId === null) return undefined;

  const pristineContainer = pristineN.containers.find(isTargetContainer);
  const targetIndex = pristineContainer?.memberIds.indexOf(pristineId) ?? -1;

  if (targetIndex === -1) return undefined;

  const correspondence = matchPristineDraft(pristineN, draftN);
  const survivorDraftId = findSurvivorDraftId(correspondence, pristineId);

  if (survivorDraftId === null) return undefined;

  return swapOptionInContainer({
    id: survivorDraftId,
    normalized: draftN,
    targetIndex,
  });
};

const revertUngroupedItemReorder = (
  pristine: Widget,
  draft: Widget,
  itemKey: string,
  occurrence: number,
): string | undefined => {
  const revertedN = swapOptionToPristineIndex(
    pristine,
    draft,
    itemKey,
    occurrence,
    (container) => container.isUngrouped,
  );

  if (!revertedN) return undefined;

  return serialize(revertedN, optionsSource(pristine)).paramsJson;
};

const revertCategoryMemberItemReorder = (
  pristine: Widget,
  draft: Widget,
  containerLabel: string,
  memberKey: string,
  occurrence: number,
): string | undefined => {
  const revertedN = swapOptionToPristineIndex(
    pristine,
    draft,
    memberKey,
    occurrence,
    (container) => !container.isUngrouped && container.label === containerLabel,
  );

  if (!revertedN) return undefined;

  return serialize(revertedN, optionsSource(pristine)).categoriesJson;
};

const revertCategoryListItemReorder = (
  pristine: Widget,
  draft: Widget,
  label: string,
): string | undefined => {
  const pristineN = normalizeWidgetOptions(pristine);
  const draftN = normalizeWidgetOptions(draft);

  if (!pristineN || !draftN) return undefined;

  const namedPristineLabels = pristineN.containers
    .filter((container) => !container.isUngrouped)
    .map((container) => container.label);
  const targetIndex = namedPristineLabels.indexOf(label);

  if (targetIndex === -1) return undefined;

  const revertedN = swapCategory({
    label,
    normalized: draftN,
    targetIndex,
  });

  return serialize(revertedN, optionsSource(pristine)).categoriesJson;
};

const revertKeyedItemTarget = (
  pristine: Widget,
  draft: Widget,
  target: Extract<RevertTarget, { kind: 'array-item' | 'array-item-property' }>,
): string | undefined => {
  if (target.fieldKey === 'params') {
    const propertyKey =
      target.kind === 'array-item-property' ? target.propertyKey : undefined;

    return revertParamsTarget(
      pristine,
      draft,
      target.itemKey,
      target.occurrenceIndex ?? 0,
      propertyKey,
    );
  }

  if (target.fieldKey === 'optionsCategories') {
    return revertCategoryTarget(pristine, draft, target);
  }

  return target.kind === 'array-item'
    ? revertArrayItem(pristine, draft, target)
    : revertArrayItemProperty(pristine, draft, target);
};

export const computeRevertedFieldValue = (
  pristine: Widget,
  draft: Widget,
  target: RevertTarget,
): string | undefined => {
  if (target.kind === 'code-hunk')
    return revertCodeHunk(pristine, draft, target);
  if (target.kind === 'record-key')
    return revertRecordKey(pristine, draft, target);
  if (target.kind === 'record-key-property')
    return revertRecordKeyProperty(pristine, draft, target);
  if (target.kind === 'reorder-ungrouped')
    return target.itemKey === undefined
      ? revertUngroupedReorder(pristine, draft)
      : revertUngroupedItemReorder(
          pristine,
          draft,
          target.itemKey,
          target.occurrenceIndex ?? 0,
        );
  if (target.kind === 'reorder-categories')
    return target.itemKey === undefined
      ? revertCategoriesReorder(pristine, draft)
      : revertCategoryListItemReorder(pristine, draft, target.itemKey);
  if (target.kind === 'reorder-members')
    return target.memberKey === undefined
      ? revertMembersReorder(pristine, draft, target.itemKey)
      : revertCategoryMemberItemReorder(
          pristine,
          draft,
          target.itemKey,
          target.memberKey,
          target.occurrenceIndex ?? 0,
        );
  if (target.kind === 'array-item' || target.kind === 'array-item-property')
    return revertKeyedItemTarget(pristine, draft, target);

  return undefined;
};
