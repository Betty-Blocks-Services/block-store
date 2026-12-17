import {
  addOption,
  findOptionIdByOccurrence,
  matchPristineDraft,
  moveOption,
  removeOption,
  UNGROUPED_CONTAINER_ID,
  updateOptionContent,
  getOptionName,
  type NormalizedOptions,
  type OptionId,
  type OptionObject,
} from '@/lib/options/normalizedOptions';
import type { FocusRequest } from '@/stores/editorUiStore';
import type { WidgetOptionsCategory } from '@/shared';
import { collapseKeyOf } from './optionFields';
import type { PendingFocusField } from './OptionDetailForm';

export interface Selection {
  name: string;
  occurrence: number;
}

export interface OptionsFocusTarget {
  expandKeys: string[];
  selection?: Selection;
  view: 'structured';
}

export const extractQuotedName = (message: string): string | undefined =>
  message.match(/"([^"]+)"/)?.[1];

export const makeUniqueName = (base: string, taken: Set<string>): string => {
  if (!taken.has(base)) {
    return base;
  }

  let index = 2;
  while (taken.has(`${base}${index}`)) {
    index += 1;
  }

  return `${base}${index}`;
};

export const takenNames = (normalized: NormalizedOptions): Set<string> =>
  new Set(
    [...normalized.optionsById.values()].map((option) => getOptionName(option)),
  );

export const selectionOf = (
  normalized: NormalizedOptions,
  id: OptionId,
): Selection | null => {
  const option = normalized.optionsById.get(id);
  if (!option) {
    return null;
  }

  const name = getOptionName(option);
  const occurrence = normalized.paramOrder
    .filter(
      (entry) =>
        getOptionName(normalized.optionsById.get(entry) ?? {}) === name,
    )
    .indexOf(id);

  return { name, occurrence };
};

export interface PendingFocusTarget {
  field: PendingFocusField;
  name: string;
  occurrence: number;
}

export interface CreateOptionResult {
  addedId: OptionId;
  next: NormalizedOptions;
  pendingFocus: PendingFocusTarget | null;
  selection: Selection | null;
}

export const buildCreateOptionResult = (
  current: NormalizedOptions,
  containerId: string,
  name: string,
  focusName: boolean,
): CreateOptionResult => {
  const next = addOption({
    containerId,
    normalized: current,
    option: { name, type: 'string' },
  });
  const addedId = next.paramOrder[next.paramOrder.length - 1];
  const selection = selectionOf(next, addedId);

  return {
    addedId,
    next,
    pendingFocus: selection
      ? {
          field: focusName ? 'name' : 'label',
          name: selection.name,
          occurrence: selection.occurrence,
        }
      : null,
    selection,
  };
};

export const resolvePendingFocusField = (
  current: NormalizedOptions | null,
  pendingFocus: PendingFocusTarget | null,
  selectedId: string | null,
): PendingFocusField | null => {
  if (!current || !pendingFocus || !selectedId) {
    return null;
  }

  const targetId = findOptionIdByOccurrence(
    current,
    pendingFocus.name,
    pendingFocus.occurrence,
  );

  return targetId === selectedId ? pendingFocus.field : null;
};

export interface UpdateOptionResult {
  next: NormalizedOptions;
  selection: Selection | null;
}

export const buildUpdateOptionResult = (
  current: NormalizedOptions,
  id: OptionId,
  option: OptionObject,
): UpdateOptionResult => {
  const next = updateOptionContent({ id, normalized: current, option });

  return { next, selection: selectionOf(next, id) };
};

export interface RemoveOptionResult {
  fallbackId: OptionId | null;
  next: NormalizedOptions;
}

export const buildRemoveOptionResult = (
  current: NormalizedOptions,
  id: OptionId,
): RemoveOptionResult => {
  const container = current.containers.find((entry) =>
    entry.memberIds.includes(id),
  );
  const siblingId = (container?.memberIds ?? []).find((entry) => entry !== id);
  const fallbackId =
    siblingId ?? current.paramOrder.find((entry) => entry !== id) ?? null;

  return { fallbackId, next: removeOption(current, id) };
};

export const buildMoveToContainerResult = (
  current: NormalizedOptions,
  id: OptionId,
  containerId: string,
  pristineNormalized: NormalizedOptions | null,
): NormalizedOptions => {
  const pristineId = pristineNormalized
    ? matchPristineDraft(pristineNormalized, current).survivors.get(id)
    : undefined;

  return moveOption({
    id,
    normalized: current,
    pristineId,
    pristineNormalized: pristineNormalized ?? undefined,
    targetContainerId: containerId,
  });
};

export interface AddCategoryResult {
  categories: WidgetOptionsCategory[];
  label: string;
}

export const buildAddCategoryResult = (
  rawCategories: WidgetOptionsCategory[],
): AddCategoryResult => {
  const label = makeUniqueName(
    'New category',
    new Set(rawCategories.map((category) => category.label)),
  );

  return { categories: [...rawCategories, { label, members: [] }], label };
};

export const collectWarnedNames = (usageNotes: string[]): Set<string> =>
  new Set(
    usageNotes
      .map(extractQuotedName)
      .filter((name): name is string => name !== undefined),
  );

const resolveParamsFocusTarget = (
  current: NormalizedOptions,
  subKey: string | undefined,
): OptionsFocusTarget => {
  if (!subKey) {
    return { expandKeys: [UNGROUPED_CONTAINER_ID], view: 'structured' };
  }

  const id = findOptionIdByOccurrence(current, subKey, 0);
  const container = id
    ? current.containers.find((entry) => entry.memberIds.includes(id))
    : undefined;

  return {
    expandKeys: container ? [collapseKeyOf(container)] : [],
    selection: { name: subKey, occurrence: 0 },
    view: 'structured',
  };
};

export const resolveOptionsFocusTarget = (
  current: NormalizedOptions | null,
  focusRequest: FocusRequest | null,
): OptionsFocusTarget | null => {
  if (!current || focusRequest?.tab !== 'options') {
    return null;
  }

  if (focusRequest.fieldKey === 'params') {
    return resolveParamsFocusTarget(current, focusRequest.subKey);
  }

  if (focusRequest.fieldKey === 'optionsCategories' && focusRequest.subKey) {
    return { expandKeys: [focusRequest.subKey], view: 'structured' };
  }

  return { expandKeys: [], view: 'structured' };
};

export const parseCategories = (json: string): WidgetOptionsCategory[] => {
  try {
    const parsed = JSON.parse(json || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};
