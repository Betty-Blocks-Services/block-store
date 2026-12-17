import { useState, type ReactElement } from 'react';
import { useDroppable } from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import { noSortableLayoutAnimation } from '@/lib/dnd';
import type {
  OptionObject,
  OptionsContainer,
} from '@/lib/options/normalizedOptions';
import { DragHandle } from '@/ui';
import { optionSortableId } from './optionFields';
import {
  OPTION_CATEGORY_ADD,
  OPTION_CATEGORY_BODY,
  OPTION_CATEGORY_CHEVRON,
  OPTION_CATEGORY_COUNT,
  OPTION_CATEGORY_EMPTY,
  OPTION_CATEGORY_HEADER,
  OPTION_CATEGORY_NAME_INPUT,
  OPTION_CATEGORY_REMOVE,
  OPTION_CATEGORY_SPACER,
  OPTION_CATEGORY_TOGGLE,
  OPTION_CATEGORY_UNGROUPED_LABEL,
  optionCategoryClass,
} from './optionStyles';
import { useFocusTarget } from '../useFocusTarget';
import { OptionOutlineRow } from './OptionOutlineRow';

export interface OutlineEntry {
  id: string;
  option: OptionObject;
}

interface CategoryBodyProps {
  entries: OutlineEntry[];
  isCollapsed: boolean;
  onSelect: (id: string) => void;
  placeholder: string;
  selectedId: string | null;
  warnedNames: Set<string>;
}

const CategoryBody = ({
  entries,
  isCollapsed,
  onSelect,
  placeholder,
  selectedId,
  warnedNames,
}: CategoryBodyProps): ReactElement | null => {
  if (isCollapsed) {
    return null;
  }

  return (
    <div className={OPTION_CATEGORY_BODY}>
      <SortableContext
        items={entries.map((entry) => optionSortableId(entry.id))}
        strategy={verticalListSortingStrategy}
      >
        {entries.length === 0 ? (
          <p className={OPTION_CATEGORY_EMPTY}>{placeholder}</p>
        ) : (
          entries.map((entry) => (
            <OptionOutlineRow
              id={entry.id}
              isSelected={entry.id === selectedId}
              key={entry.id}
              onSelect={onSelect}
              option={entry.option}
              showWarning={warnedNames.has(String(entry.option.name ?? ''))}
            />
          ))
        )}
      </SortableContext>
    </div>
  );
};

interface CategoryHeaderMetaProps {
  count: number;
  isCollapsed: boolean;
  isUngrouped?: boolean;
  label: string;
}

const CategoryHeaderMeta = ({
  count,
  isCollapsed,
  isUngrouped = false,
  label,
}: CategoryHeaderMetaProps): ReactElement => (
  <>
    <span className={OPTION_CATEGORY_CHEVRON}>{isCollapsed ? '▶' : '▼'}</span>
    <span className={isUngrouped ? OPTION_CATEGORY_UNGROUPED_LABEL : ''}>
      {label}
    </span>
    <span className={OPTION_CATEGORY_COUNT}>{count}</span>
  </>
);

export interface OptionCategoryBlockProps {
  container: OptionsContainer;
  entries: OutlineEntry[];
  isCollapsed: boolean;
  isFirst: boolean;
  isNaming: boolean;
  onAddOption: (containerId: string) => void;
  onCommitName: (label: string) => void;
  onRemoveCategory: (label: string) => void;
  onSelect: (id: string) => void;
  onToggleCollapse: () => void;
  selectedId: string | null;
  warnedNames: Set<string>;
}

export const OptionCategoryBlock = ({
  container,
  entries,
  isCollapsed,
  isFirst,
  isNaming,
  onAddOption,
  onCommitName,
  onRemoveCategory,
  onSelect,
  onToggleCollapse,
  selectedId,
  warnedNames,
}: OptionCategoryBlockProps): ReactElement => {
  const {
    attributes,
    isDragging,
    isOver,
    listeners,
    setActivatorNodeRef,
    setNodeRef,
    transform,
    transition,
  } = useSortable({
    id: container.id,
    animateLayoutChanges: noSortableLayoutAnimation,
  });

  const { isFocused, ref } = useFocusTarget<HTMLDivElement>(
    'optionsCategories',
    container.label,
  );

  const [draftName, setDraftName] = useState(container.label);

  const className = [
    optionCategoryClass(isFirst, isDragging, isOver),
    isFocused ? 'focus-highlight' : '',
  ]
    .filter((entry) => entry !== '')
    .join(' ');

  const setRefs = (node: HTMLDivElement | null): void => {
    setNodeRef(node);
    ref.current = node;
  };

  return (
    <div
      className={className}
      ref={setRefs}
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      <div className={OPTION_CATEGORY_HEADER}>
        <DragHandle
          aria-label={`Drag category ${container.label}`}
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
        />
        <button
          aria-expanded={!isCollapsed}
          aria-label={isCollapsed ? 'Expand category' : 'Collapse category'}
          className={OPTION_CATEGORY_TOGGLE}
          onClick={onToggleCollapse}
          type="button"
        >
          <CategoryHeaderMeta
            count={container.memberIds.length}
            isCollapsed={isCollapsed}
            label={isNaming ? '' : container.label}
          />
        </button>
        {isNaming && (
          <input
            autoFocus
            className={OPTION_CATEGORY_NAME_INPUT}
            onBlur={() => onCommitName(draftName)}
            onChange={(event) => setDraftName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                onCommitName(draftName);
              }
            }}
            placeholder="Category name"
            value={draftName}
          />
        )}
        <span className={OPTION_CATEGORY_SPACER} />
        <button
          className={OPTION_CATEGORY_ADD}
          onClick={() => onAddOption(container.id)}
          type="button"
        >
          + option
        </button>
        <button
          aria-label={`Remove category ${container.label}`}
          className={OPTION_CATEGORY_REMOVE}
          onClick={() => onRemoveCategory(container.label)}
          type="button"
        >
          ×
        </button>
      </div>
      <CategoryBody
        entries={entries}
        isCollapsed={isCollapsed}
        onSelect={onSelect}
        placeholder="No options yet — add one or drop an option here."
        selectedId={selectedId}
        warnedNames={warnedNames}
      />
    </div>
  );
};

export interface OptionUngroupedBlockProps {
  container: OptionsContainer;
  entries: OutlineEntry[];
  isCollapsed: boolean;
  isFirst: boolean;
  onAddOption: (containerId: string) => void;
  onSelect: (id: string) => void;
  onToggleCollapse: () => void;
  selectedId: string | null;
  warnedNames: Set<string>;
}

export const OptionUngroupedBlock = ({
  container,
  entries,
  isCollapsed,
  isFirst,
  onAddOption,
  onSelect,
  onToggleCollapse,
  selectedId,
  warnedNames,
}: OptionUngroupedBlockProps): ReactElement => {
  const { isOver, setNodeRef } = useDroppable({ id: container.id });

  const className = optionCategoryClass(isFirst, false, isOver);

  return (
    <div className={className} ref={setNodeRef}>
      <div className={OPTION_CATEGORY_HEADER}>
        <DragHandle aria-label="" placeholder />
        <button
          aria-expanded={!isCollapsed}
          aria-label={isCollapsed ? 'Expand category' : 'Collapse category'}
          className={OPTION_CATEGORY_TOGGLE}
          onClick={onToggleCollapse}
          type="button"
        >
          <CategoryHeaderMeta
            count={container.memberIds.length}
            isCollapsed={isCollapsed}
            isUngrouped
            label={container.label}
          />
        </button>
        <span className={OPTION_CATEGORY_SPACER} />
        <button
          className={OPTION_CATEGORY_ADD}
          onClick={() => onAddOption(container.id)}
          type="button"
        >
          + option
        </button>
      </div>
      <CategoryBody
        entries={entries}
        isCollapsed={isCollapsed}
        onSelect={onSelect}
        placeholder="No options here yet — drop an option here."
        selectedId={selectedId}
        warnedNames={warnedNames}
      />
    </div>
  );
};
