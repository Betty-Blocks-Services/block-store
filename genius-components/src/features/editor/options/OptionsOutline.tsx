import { useState, type ReactElement } from 'react';
import {
  closestCenter,
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';

import { restrictToVerticalAxis } from '@/lib/dnd';
import {
  getOptionName,
  reorderCategory,
  UNGROUPED_CONTAINER_ID,
  type NormalizedOptions,
  type OptionsContainer,
} from '@/lib/options/normalizedOptions';
import {
  getOptionType,
  isOptionSortableId,
  optionIdFromSortable,
} from './optionFields';
import { DragHandleIcon } from '@/ui';
import { findContainerOfOption } from './optionLookup';
import {
  dropOptionAt,
  finalizeCategoryDrag,
  finalizeOptionDrag,
  isSameCategoryOrder,
  isSameNormalized,
  reconcileUngrouped,
  resolveEntries,
  resolveOverTarget,
} from './optionOutlineDrag';
import {
  OptionCategoryBlock,
  OptionUngroupedBlock,
} from './OptionCategoryBlock';
import {
  OPTION_CATEGORY_CHEVRON,
  OPTION_CATEGORY_COUNT,
  OPTION_CATEGORY_DRAG_OVERLAY,
  OPTION_CATEGORY_HEADER,
  OPTION_CHIP,
  OPTION_OUTLINE,
  OPTION_ROW_DRAG_OVERLAY,
  OPTION_ROW_NAME,
  OVERLAY_GRIP,
} from './optionStyles';

export interface OptionsOutlineProps {
  collapsedKeys: Set<string>;
  layout: NormalizedOptions;
  namingLabel: string | null;
  onAddOption: (containerId: string) => void;
  onCommitCategoryName: (previousLabel: string, nextLabel: string) => void;
  onCommitNormalized: (next: NormalizedOptions) => void;
  onRemoveCategory: (label: string) => void;
  onSelect: (id: string) => void;
  onToggleCollapse: (key: string) => void;
  selectedId: string | null;
  warnedNames: Set<string>;
}

export const OptionsOutline = ({
  collapsedKeys,
  layout,
  namingLabel,
  onAddOption,
  onCommitCategoryName,
  onCommitNormalized,
  onRemoveCategory,
  onSelect,
  onToggleCollapse,
  selectedId,
  warnedNames,
}: OptionsOutlineProps): ReactElement => {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [dragNormalized, setDragNormalized] =
    useState<NormalizedOptions | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const view = dragNormalized ? reconcileUngrouped(dragNormalized) : layout;

  const categoryIds = view.containers
    .filter((container) => !container.isUngrouped)
    .map((container) => container.id);

  const activeOption =
    activeId && isOptionSortableId(activeId)
      ? view.optionsById.get(optionIdFromSortable(activeId))
      : undefined;
  const activeCategory =
    activeId && !isOptionSortableId(activeId)
      ? view.containers.find((container) => container.id === activeId)
      : undefined;

  const collisionDetection: CollisionDetection = (args) => {
    if (isOptionSortableId(String(args.active.id))) {
      return closestCorners(args);
    }

    const categoryDroppables = args.droppableContainers.filter((entry) =>
      categoryIds.includes(String(entry.id)),
    );

    return closestCenter({ ...args, droppableContainers: categoryDroppables });
  };

  const handleDragStart = (event: DragStartEvent): void => {
    setActiveId(String(event.active.id));
    setDragNormalized(layout);
  };

  const handleOptionDragOver = (
    current: NormalizedOptions,
    optionId: string,
    overId: string,
  ): void => {
    const target = resolveOverTarget(current, overId);
    if (!target) {
      return;
    }

    const source = findContainerOfOption(current, optionId);
    if (source && source.id === target.containerId) {
      const fromIndex = source.memberIds.indexOf(optionId);
      if (fromIndex === target.index || target.index < 0) {
        return;
      }
    }

    const next = dropOptionAt(current, optionId, target);
    if (isSameNormalized(next, current)) {
      return;
    }

    setDragNormalized(next);
  };

  const handleCategoryDragOver = (
    current: NormalizedOptions,
    activeContainerId: string,
    overId: string,
  ): void => {
    const named = current.containers.filter(
      (container) => !container.isUngrouped,
    );
    const targetIndex = named.findIndex((container) => container.id === overId);
    const activeLabel = current.containers.find(
      (container) => container.id === activeContainerId,
    )?.label;

    if (targetIndex < 0 || activeLabel === undefined || activeId === overId) {
      return;
    }

    const next = reorderCategory({
      label: activeLabel,
      normalized: current,
      targetIndex,
    });
    if (isSameCategoryOrder(next, current)) {
      return;
    }

    setDragNormalized(next);
  };

  const handleDragOver = (event: DragOverEvent): void => {
    const { active, over } = event;
    if (!over) {
      return;
    }

    const activeIdString = String(active.id);
    const overId = String(over.id);
    const current = view;

    if (isOptionSortableId(activeIdString)) {
      handleOptionDragOver(
        current,
        optionIdFromSortable(activeIdString),
        overId,
      );
      return;
    }

    handleCategoryDragOver(current, activeIdString, overId);
  };

  const handleDragEnd = (event: DragEndEvent): void => {
    const activeIdString = String(event.active.id);

    if (event.over && dragNormalized) {
      if (isOptionSortableId(activeIdString)) {
        const finalized = finalizeOptionDrag(
          layout,
          view,
          optionIdFromSortable(activeIdString),
        );

        if (finalized && !isSameNormalized(finalized, layout)) {
          onCommitNormalized(finalized);
        }
      } else {
        const finalized = finalizeCategoryDrag(layout, view, activeIdString);

        if (finalized && !isSameCategoryOrder(finalized, layout)) {
          onCommitNormalized(finalized);
        }
      }
    }

    setActiveId(null);
    setDragNormalized(null);
  };

  const handleDragCancel = (): void => {
    setActiveId(null);
    setDragNormalized(null);
  };

  const renderContainer = (
    container: OptionsContainer,
    isFirst: boolean,
  ): ReactElement => {
    const key = container.isUngrouped
      ? UNGROUPED_CONTAINER_ID
      : container.label;
    const isCollapsed = collapsedKeys.has(key);
    const entries = resolveEntries(view, container);

    if (container.isUngrouped) {
      return (
        <OptionUngroupedBlock
          container={container}
          entries={entries}
          isCollapsed={isCollapsed}
          isFirst={isFirst}
          key={container.id}
          onAddOption={onAddOption}
          onSelect={onSelect}
          onToggleCollapse={() => onToggleCollapse(key)}
          selectedId={selectedId}
          warnedNames={warnedNames}
        />
      );
    }

    return (
      <OptionCategoryBlock
        container={container}
        entries={entries}
        isCollapsed={isCollapsed}
        isFirst={isFirst}
        isNaming={namingLabel === container.label}
        key={container.id}
        onAddOption={onAddOption}
        onCommitName={(nextLabel) =>
          onCommitCategoryName(container.label, nextLabel)
        }
        onRemoveCategory={onRemoveCategory}
        onSelect={onSelect}
        onToggleCollapse={() => onToggleCollapse(key)}
        selectedId={selectedId}
        warnedNames={warnedNames}
      />
    );
  };

  return (
    <DndContext
      collisionDetection={collisionDetection}
      modifiers={[restrictToVerticalAxis]}
      onDragCancel={handleDragCancel}
      onDragEnd={handleDragEnd}
      onDragOver={handleDragOver}
      onDragStart={handleDragStart}
      sensors={sensors}
    >
      <div className={OPTION_OUTLINE}>
        <SortableContext
          items={categoryIds}
          strategy={verticalListSortingStrategy}
        >
          {view.containers.map((container, index) =>
            renderContainer(container, index === 0),
          )}
        </SortableContext>
      </div>

      <DragOverlay dropAnimation={null}>
        {activeOption && (
          <div className={OPTION_ROW_DRAG_OVERLAY}>
            <span className={OVERLAY_GRIP}>
              <DragHandleIcon className="h-[14px] w-[14px]" />
            </span>
            <span className={OPTION_ROW_NAME}>
              {getOptionName(activeOption) || '(unnamed)'}
            </span>
            <span className={OPTION_CHIP}>{getOptionType(activeOption)}</span>
          </div>
        )}
        {activeCategory && (
          <div className={OPTION_CATEGORY_DRAG_OVERLAY}>
            <div className={OPTION_CATEGORY_HEADER}>
              <span className={OVERLAY_GRIP}>
                <DragHandleIcon className="h-[14px] w-[14px]" />
              </span>
              <span className={OPTION_CATEGORY_CHEVRON}>▶</span>
              <span>{activeCategory.label}</span>
              <span className={OPTION_CATEGORY_COUNT}>
                {activeCategory.memberIds.length}
              </span>
            </div>
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
};
