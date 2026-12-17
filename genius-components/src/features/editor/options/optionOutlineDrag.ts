import {
  moveOption,
  reorderCategory,
  reorderOptionInContainer,
  UNGROUPED_CONTAINER_ID,
  type NormalizedOptions,
  type OptionId,
  type OptionsContainer,
} from '@/lib/options/normalizedOptions';
import { isOptionSortableId, optionIdFromSortable } from './optionFields';
import { findContainerOfOption } from './optionLookup';
import type { OutlineEntry } from './OptionCategoryBlock';

export interface OverTarget {
  containerId: string;
  index: number;
}

export const reconcileUngrouped = (
  normalized: NormalizedOptions,
): NormalizedOptions => {
  const namedMembers = new Set(
    normalized.containers
      .filter((container) => !container.isUngrouped)
      .flatMap((container) => container.memberIds),
  );
  const ungroupedIds = normalized.paramOrder.filter(
    (id) => !namedMembers.has(id),
  );

  return {
    ...normalized,
    containers: normalized.containers.map((container) =>
      container.isUngrouped
        ? { ...container, memberIds: ungroupedIds }
        : container,
    ),
  };
};

export const resolveEntries = (
  view: NormalizedOptions,
  container: OptionsContainer,
): OutlineEntry[] =>
  container.memberIds
    .map((id) => {
      const option = view.optionsById.get(id);
      return option ? { id, option } : undefined;
    })
    .filter((entry): entry is OutlineEntry => entry !== undefined);

export const resolveOverTarget = (
  view: NormalizedOptions,
  overId: string,
): OverTarget | null => {
  if (isOptionSortableId(overId)) {
    const id = optionIdFromSortable(overId);
    const container = findContainerOfOption(view, id);

    return container
      ? { containerId: container.id, index: container.memberIds.indexOf(id) }
      : null;
  }

  const container = view.containers.find((entry) => entry.id === overId);

  return container
    ? { containerId: overId, index: container.memberIds.length }
    : null;
};

export const dropOptionAt = (
  view: NormalizedOptions,
  id: string,
  target: OverTarget,
): NormalizedOptions => {
  const source = findContainerOfOption(view, id);

  if (source && source.id === target.containerId) {
    return reorderOptionInContainer({
      id,
      normalized: view,
      targetIndex: target.index,
    });
  }

  if (target.containerId === UNGROUPED_CONTAINER_ID) {
    const moved = moveOption({
      id,
      normalized: view,
      targetContainerId: UNGROUPED_CONTAINER_ID,
    });

    return reorderOptionInContainer({
      id,
      normalized: moved,
      targetIndex: target.index,
    });
  }

  return moveOption({
    id,
    normalized: view,
    targetContainerId: target.containerId,
    targetIndex: target.index,
  });
};

export const sameOrder = (left: string[], right: string[]): boolean =>
  left.length === right.length &&
  left.every((entry, index) => entry === right[index]);

export const isSameNormalized = (
  left: NormalizedOptions,
  right: NormalizedOptions,
): boolean =>
  sameOrder(left.paramOrder, right.paramOrder) &&
  left.containers.length === right.containers.length &&
  left.containers.every((container, index) =>
    sameOrder(container.memberIds, right.containers[index].memberIds),
  );

const namedContainerIds = (normalized: NormalizedOptions): string[] =>
  normalized.containers
    .filter((container) => !container.isUngrouped)
    .map((container) => container.id);

export const isSameCategoryOrder = (
  left: NormalizedOptions,
  right: NormalizedOptions,
): boolean => sameOrder(namedContainerIds(left), namedContainerIds(right));

export const finalizeOptionDrag = (
  base: NormalizedOptions,
  preview: NormalizedOptions,
  id: OptionId,
): NormalizedOptions | null => {
  const sourceContainer = findContainerOfOption(base, id);
  const finalContainer = findContainerOfOption(preview, id);

  if (!sourceContainer || !finalContainer) {
    return null;
  }

  const finalIndex = finalContainer.memberIds.indexOf(id);

  if (finalContainer.id === sourceContainer.id) {
    return reorderOptionInContainer({
      id,
      normalized: base,
      targetIndex: finalIndex,
    });
  }

  if (finalContainer.isUngrouped) {
    const membersOnly = moveOption({
      id,
      normalized: base,
      targetContainerId: UNGROUPED_CONTAINER_ID,
    });

    return reorderOptionInContainer({
      id,
      normalized: membersOnly,
      targetIndex: finalIndex,
    });
  }

  return moveOption({
    id,
    normalized: base,
    targetContainerId: finalContainer.id,
    targetIndex: finalIndex,
  });
};

export const finalizeCategoryDrag = (
  base: NormalizedOptions,
  preview: NormalizedOptions,
  containerId: string,
): NormalizedOptions | null => {
  const label = base.containers.find(
    (container) => container.id === containerId,
  )?.label;
  if (label === undefined) {
    return null;
  }

  const namedPreview = preview.containers.filter(
    (container) => !container.isUngrouped,
  );
  const targetIndex = namedPreview.findIndex(
    (container) => container.id === containerId,
  );
  if (targetIndex < 0) {
    return null;
  }

  return reorderCategory({ label, normalized: base, targetIndex });
};
