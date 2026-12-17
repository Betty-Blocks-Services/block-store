import type { WidgetOptionsCategory } from '@/shared';

export type OptionId = string;

export type OptionObject = Record<string, unknown>;

export interface OptionsContainer {
  id: string;
  isUngrouped: boolean;
  label: string;
  memberIds: OptionId[];
}

export interface NormalizedOptions {
  containers: OptionsContainer[];
  optionsById: Map<OptionId, OptionObject>;
  paramOrder: OptionId[];
}

export interface DraftCorrespondence {
  added: OptionId[];
  removed: OptionId[];
  survivors: Map<OptionId, OptionId>;
}

export interface PristineSource {
  pristineCategoriesJson: string;
  pristineParamsJson: string;
}

export interface SerializedOptions {
  categoriesJson: string;
  paramsJson: string;
}

export interface RenameResult {
  collidesWith: OptionId | null;
  options: NormalizedOptions;
}

interface AddOptionInput {
  containerId: string;
  normalized: NormalizedOptions;
  option: OptionObject;
}

interface MoveOptionInput {
  id: OptionId;
  normalized: NormalizedOptions;
  pristineId?: OptionId;
  pristineNormalized?: NormalizedOptions;
  targetContainerId: string;
  targetIndex?: number;
}

interface ReorderCategoryInput {
  index?: number;
  label?: string;
  normalized: NormalizedOptions;
  targetIndex: number;
}

interface ReorderOptionInContainerInput {
  id: OptionId;
  normalized: NormalizedOptions;
  targetIndex: number;
}

interface RenameOptionInput {
  id: OptionId;
  name: string;
  normalized: NormalizedOptions;
}

interface UpdateOptionContentInput {
  id: OptionId;
  normalized: NormalizedOptions;
  option: OptionObject;
}

interface UpdateOptionPropertyInput {
  id: OptionId;
  normalized: NormalizedOptions;
  option: OptionObject;
  propertyKey: string;
}

export const UNGROUPED_CONTAINER_ID = 'ungrouped';

export const UNGROUPED_LABEL = 'Ungrouped';

const getString = (value: unknown): string =>
  typeof value === 'string' ? value : '';

export const getOptionName = (option: OptionObject): string =>
  getString(option.name);

const serializeField = (value: unknown): string =>
  JSON.stringify(value, null, 2);

const stableStringify = (value: unknown): string => {
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(',')}]`;
  }

  if (typeof value === 'object' && value !== null) {
    const entries = Object.entries(value)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(
        ([key, nested]) => `${JSON.stringify(key)}:${stableStringify(nested)}`,
      );

    return `{${entries.join(',')}}`;
  }

  return JSON.stringify(value);
};

export const isSameContent = (left: unknown, right: unknown): boolean =>
  stableStringify(left) === stableStringify(right);

const parseOptionArray = (json: string): OptionObject[] | null => {
  try {
    const parsed = JSON.parse(json || '[]');

    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

const parseCategoryArray = (json: string): WidgetOptionsCategory[] | null => {
  try {
    const parsed = JSON.parse(json || '[]');

    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

const normalizeParts = (
  options: OptionObject[],
  categories: WidgetOptionsCategory[],
): NormalizedOptions => {
  const optionsById = new Map<OptionId, OptionObject>();
  const paramOrder: OptionId[] = [];
  const idsByName = new Map<string, OptionId[]>();

  options.forEach((option, index) => {
    const id = `opt-${index}`;
    optionsById.set(id, option);
    paramOrder.push(id);

    const name = getOptionName(option);
    if (name === '') {
      return;
    }

    const queue = idsByName.get(name) ?? [];
    queue.push(id);
    idsByName.set(name, queue);
  });

  const claimed = new Set<OptionId>();

  const namedContainers: OptionsContainer[] = categories.map(
    (category, index) => {
      const memberIds = (category.members ?? [])
        .map((name) => {
          const queue = idsByName.get(name);
          const nextId = queue?.find((id) => !claimed.has(id));
          if (nextId === undefined) {
            return undefined;
          }

          claimed.add(nextId);
          return nextId;
        })
        .filter((id): id is OptionId => id !== undefined);

      return {
        id: `cat-${index}`,
        isUngrouped: false,
        label: category.label,
        memberIds,
      };
    },
  );

  const ungroupedIds = paramOrder.filter((id) => !claimed.has(id));

  const ungroupedContainer: OptionsContainer = {
    id: UNGROUPED_CONTAINER_ID,
    isUngrouped: true,
    label: UNGROUPED_LABEL,
    memberIds: ungroupedIds,
  };

  return {
    containers: [...namedContainers, ungroupedContainer],
    optionsById,
    paramOrder,
  };
};

export const normalize = (
  paramsJson: string,
  categoriesJson: string,
): NormalizedOptions | null => {
  const options = parseOptionArray(paramsJson);
  const categories = parseCategoryArray(categoriesJson);

  if (options === null || categories === null) {
    return null;
  }

  return normalizeParts(options, categories);
};

const cloneNormalized = (normalized: NormalizedOptions): NormalizedOptions => ({
  containers: normalized.containers.map((container) => ({
    ...container,
    memberIds: [...container.memberIds],
  })),
  optionsById: new Map(normalized.optionsById),
  paramOrder: [...normalized.paramOrder],
});

const groupIdsByName = (
  normalized: NormalizedOptions,
): Map<string, OptionId[]> => {
  const groups = new Map<string, OptionId[]>();

  normalized.paramOrder.forEach((id) => {
    const name = getOptionName(normalized.optionsById.get(id) ?? {});
    const bucket = groups.get(name) ?? [];
    bucket.push(id);
    groups.set(name, bucket);
  });

  return groups;
};

export const matchPristineDraft = (
  pristineN: NormalizedOptions,
  draftN: NormalizedOptions,
): DraftCorrespondence => {
  const pristineGroups = groupIdsByName(pristineN);
  const draftGroups = groupIdsByName(draftN);
  const survivors = new Map<OptionId, OptionId>();
  const removed: OptionId[] = [];

  pristineN.paramOrder.forEach((pristineId) => {
    const name = getOptionName(pristineN.optionsById.get(pristineId) ?? {});
    const pristineIds = pristineGroups.get(name) ?? [];
    const draftIds = draftGroups.get(name) ?? [];
    const position = pristineIds.indexOf(pristineId);
    const draftId = draftIds[position];

    if (draftId === undefined) {
      removed.push(pristineId);
      return;
    }

    survivors.set(draftId, pristineId);
  });

  const matchedDraftIds = new Set(survivors.keys());
  const added = draftN.paramOrder.filter((id) => !matchedDraftIds.has(id));

  return { added, removed, survivors };
};

export const updateOptionContent = ({
  id,
  normalized,
  option,
}: UpdateOptionContentInput): NormalizedOptions => {
  const next = cloneNormalized(normalized);

  if (next.optionsById.has(id)) {
    next.optionsById.set(id, option);
  }

  return next;
};

export const updateOptionProperty = ({
  id,
  normalized,
  option,
  propertyKey,
}: UpdateOptionPropertyInput): NormalizedOptions => {
  const next = cloneNormalized(normalized);
  const current = next.optionsById.get(id);

  if (!current) return next;

  const hasPristineValue = Object.prototype.hasOwnProperty.call(
    option,
    propertyKey,
  );

  const restored = Object.keys(option).reduce<OptionObject>((record, key) => {
    if (key === propertyKey) return { ...record, [key]: option[key] };
    if (!(key in current)) return record;
    return { ...record, [key]: current[key] };
  }, {});

  const withDraftExtras = Object.keys(current).reduce<OptionObject>(
    (record, key) => {
      if (key in record) return record;
      if (key === propertyKey && !hasPristineValue) return record;
      return { ...record, [key]: current[key] };
    },
    restored,
  );

  next.optionsById.set(id, withDraftExtras);

  return next;
};

let optionIdCounter = 0;

const createOptionId = (): OptionId => {
  optionIdCounter += 1;
  return `new-${optionIdCounter}`;
};

export const addOption = ({
  containerId,
  normalized,
  option,
}: AddOptionInput): NormalizedOptions => {
  const next = cloneNormalized(normalized);
  const id = createOptionId();
  next.optionsById.set(id, option);
  next.paramOrder.push(id);

  const container = next.containers.find((entry) => entry.id === containerId);
  if (container && !container.isUngrouped) {
    container.memberIds.push(id);
  }

  return next;
};

export const removeOption = (
  normalized: NormalizedOptions,
  id: OptionId,
): NormalizedOptions => {
  const next = cloneNormalized(normalized);
  next.optionsById.delete(id);
  next.paramOrder = next.paramOrder.filter((entry) => entry !== id);
  next.containers.forEach((container) => {
    container.memberIds = container.memberIds.filter((entry) => entry !== id);
  });

  return next;
};

const findCollision = (
  normalized: NormalizedOptions,
  id: OptionId,
  name: string,
): OptionId | null => {
  if (name === '') {
    return null;
  }

  const match = [...normalized.optionsById.entries()].find(
    ([entryId, option]) => entryId !== id && getOptionName(option) === name,
  );

  return match ? match[0] : null;
};

export const renameOption = ({
  id,
  name,
  normalized,
}: RenameOptionInput): RenameResult => {
  const next = cloneNormalized(normalized);
  const collidesWith = findCollision(next, id, name);
  const option = next.optionsById.get(id);

  if (option !== undefined) {
    next.optionsById.set(id, { ...option, name });
  }

  return { collidesWith, options: next };
};

const clampIndex = (value: number, size: number): number =>
  Math.min(Math.max(value, 0), size);

const collectNamedMemberIds = (
  normalized: NormalizedOptions,
): Set<OptionId> => {
  const named = new Set<OptionId>();
  normalized.containers.forEach((container) => {
    if (!container.isUngrouped) {
      container.memberIds.forEach((entry) => named.add(entry));
    }
  });

  return named;
};

const getUngroupedIndex = (
  normalized: NormalizedOptions,
  id: OptionId,
): number => {
  const namedMemberIds = collectNamedMemberIds(normalized);

  return normalized.paramOrder
    .filter((entry) => !namedMemberIds.has(entry))
    .indexOf(id);
};

export interface OptionMembership {
  label: string;
  memberIndex: number;
}

export const findOptionIdByOccurrence = (
  normalized: NormalizedOptions,
  name: string,
  occurrence: number,
): OptionId | null => {
  const matches = normalized.paramOrder.filter(
    (id) => getOptionName(normalized.optionsById.get(id) ?? {}) === name,
  );

  return matches[occurrence] ?? null;
};

export const occurrenceOf = (
  normalized: NormalizedOptions,
  id: OptionId,
): number => {
  const name = getOptionName(normalized.optionsById.get(id) ?? {});
  const sameName = normalized.paramOrder.filter(
    (candidate) =>
      getOptionName(normalized.optionsById.get(candidate) ?? {}) === name,
  );

  return sameName.indexOf(id);
};

export const getOptionMembership = (
  normalized: NormalizedOptions,
  id: OptionId,
): OptionMembership => {
  const container = normalized.containers.find(
    (entry) => !entry.isUngrouped && entry.memberIds.includes(id),
  );

  if (!container) {
    return { label: UNGROUPED_LABEL, memberIndex: -1 };
  }

  return {
    label: container.label,
    memberIndex: container.memberIds.indexOf(id),
  };
};

const reorderUngroupedInParams = (
  next: NormalizedOptions,
  id: OptionId,
  targetIndex: number,
): NormalizedOptions => {
  const namedMemberIds = collectNamedMemberIds(next);
  const ungroupedOthers = next.paramOrder.filter(
    (entry) => entry !== id && !namedMemberIds.has(entry),
  );
  const withoutId = next.paramOrder.filter((entry) => entry !== id);
  const clamped = clampIndex(targetIndex, ungroupedOthers.length);

  const resolveInsertAt = (): number => {
    if (ungroupedOthers.length === 0) {
      return withoutId.length;
    }

    if (clamped >= ungroupedOthers.length) {
      return withoutId.indexOf(ungroupedOthers[ungroupedOthers.length - 1]) + 1;
    }

    return withoutId.indexOf(ungroupedOthers[clamped]);
  };

  const insertAt = resolveInsertAt();
  next.paramOrder = [
    ...withoutId.slice(0, insertAt),
    id,
    ...withoutId.slice(insertAt),
  ];

  return next;
};

const spliceMember = (
  memberIds: OptionId[],
  id: OptionId,
  index: number,
): OptionId[] => {
  const clamped = clampIndex(index, memberIds.length);

  return [...memberIds.slice(0, clamped), id, ...memberIds.slice(clamped)];
};

export const moveOption = ({
  id,
  normalized,
  pristineId,
  pristineNormalized,
  targetContainerId,
  targetIndex,
}: MoveOptionInput): NormalizedOptions => {
  const next = cloneNormalized(normalized);
  next.containers.forEach((container) => {
    if (!container.isUngrouped) {
      container.memberIds = container.memberIds.filter((entry) => entry !== id);
    }
  });

  const target = next.containers.find(
    (entry) => entry.id === targetContainerId,
  );
  if (!target) {
    return next;
  }

  if (targetIndex !== undefined) {
    if (target.isUngrouped) {
      return next;
    }

    target.memberIds = spliceMember(target.memberIds, id, targetIndex);
    return next;
  }

  const pristineHome =
    pristineNormalized && pristineId !== undefined
      ? getOptionMembership(pristineNormalized, pristineId)
      : null;
  const isHomecoming =
    pristineHome !== null && pristineHome.label === target.label;

  if (target.isUngrouped) {
    if (isHomecoming && pristineNormalized && pristineId !== undefined) {
      const ungroupedIndex = getUngroupedIndex(pristineNormalized, pristineId);
      return reorderUngroupedInParams(next, id, ungroupedIndex);
    }

    return next;
  }

  if (isHomecoming && pristineHome) {
    target.memberIds = spliceMember(
      target.memberIds,
      id,
      pristineHome.memberIndex,
    );
    return next;
  }

  target.memberIds = [...target.memberIds, id];
  return next;
};

export const reorderOptionInContainer = ({
  id,
  normalized,
  targetIndex,
}: ReorderOptionInContainerInput): NormalizedOptions => {
  const next = cloneNormalized(normalized);
  const container = next.containers.find(
    (entry) => !entry.isUngrouped && entry.memberIds.includes(id),
  );

  if (!container) {
    return reorderUngroupedInParams(next, id, targetIndex);
  }

  const withoutId = container.memberIds.filter((entry) => entry !== id);
  container.memberIds = spliceMember(withoutId, id, targetIndex);

  return next;
};

export const reorderCategory = ({
  index,
  label,
  normalized,
  targetIndex,
}: ReorderCategoryInput): NormalizedOptions => {
  const next = cloneNormalized(normalized);
  const named = next.containers.filter((container) => !container.isUngrouped);
  const ungrouped = next.containers.filter(
    (container) => container.isUngrouped,
  );

  const sourceIndex =
    label !== undefined
      ? named.findIndex((container) => container.label === label)
      : (index ?? -1);

  if (sourceIndex < 0 || sourceIndex >= named.length) {
    return next;
  }

  const [moved] = named.splice(sourceIndex, 1);
  const destination = clampIndex(targetIndex, named.length);
  named.splice(destination, 0, moved);
  next.containers = [...named, ...ungrouped];

  return next;
};

const swapUngroupedInParams = (
  next: NormalizedOptions,
  id: OptionId,
  targetIndex: number,
): NormalizedOptions => {
  const namedMemberIds = collectNamedMemberIds(next);
  const isUngroupedEntry = (entry: OptionId): boolean =>
    !namedMemberIds.has(entry);
  const ungrouped = next.paramOrder.filter(isUngroupedEntry);
  const currentIndex = ungrouped.indexOf(id);

  if (
    currentIndex === -1 ||
    targetIndex < 0 ||
    targetIndex >= ungrouped.length
  ) {
    return next;
  }

  const swapped = [...ungrouped];
  swapped[currentIndex] = swapped[targetIndex];
  swapped[targetIndex] = id;

  const queue = [...swapped];
  next.paramOrder = next.paramOrder.map((entry) =>
    isUngroupedEntry(entry) ? (queue.shift() ?? entry) : entry,
  );

  return next;
};

export const swapOptionInContainer = ({
  id,
  normalized,
  targetIndex,
}: ReorderOptionInContainerInput): NormalizedOptions => {
  const next = cloneNormalized(normalized);
  const container = next.containers.find(
    (entry) => !entry.isUngrouped && entry.memberIds.includes(id),
  );

  if (!container) {
    return swapUngroupedInParams(next, id, targetIndex);
  }

  const currentIndex = container.memberIds.indexOf(id);

  if (
    currentIndex === -1 ||
    targetIndex < 0 ||
    targetIndex >= container.memberIds.length
  ) {
    return next;
  }

  const occupant = container.memberIds[targetIndex];
  container.memberIds[currentIndex] = occupant;
  container.memberIds[targetIndex] = id;

  return next;
};

export const swapCategory = ({
  label,
  normalized,
  targetIndex,
}: ReorderCategoryInput): NormalizedOptions => {
  const next = cloneNormalized(normalized);
  const named = next.containers.filter((container) => !container.isUngrouped);
  const ungrouped = next.containers.filter(
    (container) => container.isUngrouped,
  );

  const currentIndex =
    label !== undefined
      ? named.findIndex((container) => container.label === label)
      : -1;

  if (currentIndex === -1 || targetIndex < 0 || targetIndex >= named.length) {
    return next;
  }

  const occupant = named[targetIndex];
  named[targetIndex] = named[currentIndex];
  named[currentIndex] = occupant;
  next.containers = [...named, ...ungrouped];

  return next;
};

interface RestoreMembershipInput {
  id: OptionId;
  memberIndex: number;
  normalized: NormalizedOptions;
  targetLabel: string;
}

export const restoreOptionMembership = ({
  id,
  memberIndex,
  normalized,
  targetLabel,
}: RestoreMembershipInput): NormalizedOptions => {
  const next = cloneNormalized(normalized);

  next.containers.forEach((container) => {
    if (!container.isUngrouped) {
      container.memberIds = container.memberIds.filter((entry) => entry !== id);
    }
  });

  if (targetLabel === UNGROUPED_LABEL) {
    return next;
  }

  const target = next.containers.find(
    (container) => !container.isUngrouped && container.label === targetLabel,
  );

  if (target) {
    target.memberIds = spliceMember(target.memberIds, id, memberIndex);
  }

  return next;
};

interface RestoreOptionInput {
  memberIndex: number;
  normalized: NormalizedOptions;
  option: OptionObject;
  paramIndex: number;
  targetLabel: string;
}

export const restoreOption = ({
  memberIndex,
  normalized,
  option,
  paramIndex,
  targetLabel,
}: RestoreOptionInput): NormalizedOptions => {
  const next = cloneNormalized(normalized);
  const id = createOptionId();
  next.optionsById.set(id, option);

  const index = clampIndex(paramIndex, next.paramOrder.length);
  next.paramOrder = [
    ...next.paramOrder.slice(0, index),
    id,
    ...next.paramOrder.slice(index),
  ];

  return restoreOptionMembership({
    id,
    memberIndex,
    normalized: next,
    targetLabel,
  });
};

const buildParams = (
  normalized: NormalizedOptions,
  pristineParams: OptionObject[],
  pristineN: NormalizedOptions,
  correspondence: DraftCorrespondence,
): OptionObject[] => {
  const { survivors } = correspondence;
  const pristineIndexById = new Map<OptionId, number>(
    pristineN.paramOrder.map((id, index) => [id, index]),
  );

  return normalized.paramOrder.map((draftId) => {
    const draftOption = normalized.optionsById.get(draftId) ?? {};
    const pristineId = survivors.get(draftId);
    if (pristineId === undefined) {
      return draftOption;
    }

    const pristineOption =
      pristineParams[pristineIndexById.get(pristineId) ?? -1];

    return isSameContent(draftOption, pristineOption)
      ? pristineOption
      : draftOption;
  });
};

const buildCategories = (
  normalized: NormalizedOptions,
  pristineCategories: WidgetOptionsCategory[],
): WidgetOptionsCategory[] => {
  const pristineByLabel = new Map<string, WidgetOptionsCategory>(
    pristineCategories.map((category) => [category.label, category]),
  );
  const namedContainers = normalized.containers.filter(
    (container) => !container.isUngrouped,
  );

  return namedContainers.map((container) => {
    const pristineCategory = pristineByLabel.get(container.label);
    const members = container.memberIds
      .map((id) => getOptionName(normalized.optionsById.get(id) ?? {}))
      .filter((name) => name !== '');

    if (pristineCategory && isSameContent(members, pristineCategory.members)) {
      return pristineCategory;
    }

    const base = pristineCategory ?? { label: container.label, members: [] };

    return { ...base, label: container.label, members };
  });
};

export const serialize = (
  normalized: NormalizedOptions,
  { pristineCategoriesJson, pristineParamsJson }: PristineSource,
): SerializedOptions => {
  const pristineParams = parseOptionArray(pristineParamsJson) ?? [];
  const pristineCategories = parseCategoryArray(pristineCategoriesJson) ?? [];
  const pristineN = normalizeParts(pristineParams, pristineCategories);
  const correspondence = matchPristineDraft(pristineN, normalized);

  const nextParams = buildParams(
    normalized,
    pristineParams,
    pristineN,
    correspondence,
  );
  const nextCategories = buildCategories(normalized, pristineCategories);

  const paramsJson = isSameContent(nextParams, pristineParams)
    ? pristineParamsJson
    : serializeField(nextParams);
  const categoriesJson = isSameContent(nextCategories, pristineCategories)
    ? pristineCategoriesJson
    : serializeField(nextCategories);

  return { categoriesJson, paramsJson };
};
