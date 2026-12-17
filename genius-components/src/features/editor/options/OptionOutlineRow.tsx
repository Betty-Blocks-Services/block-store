import { useMemo, type ReactElement } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import { noSortableLayoutAnimation } from '@/lib/dnd';
import {
  getOptionName,
  type OptionObject,
} from '@/lib/options/normalizedOptions';
import { useEditorStore } from '@/stores/editorStore';
import { DragHandle, StatusDot } from '@/ui';
import { getOptionType, optionSortableId } from './optionFields';
import { occurrenceOfOptionId } from './optionOccurrence';
import { OPTION_CHIP, optionRowClass, OPTION_ROW_NAME } from './optionStyles';
import { useFocusTarget } from '../useFocusTarget';

export interface OptionOutlineRowProps {
  id: string;
  isSelected: boolean;
  onSelect: (id: string) => void;
  option: OptionObject;
  showWarning: boolean;
}

export const OptionOutlineRow = ({
  id,
  isSelected,
  onSelect,
  option,
  showWarning,
}: OptionOutlineRowProps): ReactElement => {
  const name = getOptionName(option);
  const params = useEditorStore((state) => state.draft?.params ?? '');
  const occurrenceIndex = useMemo(
    () => occurrenceOfOptionId(params, id),
    [id, params],
  );

  const {
    attributes,
    isDragging,
    listeners,
    setActivatorNodeRef,
    setNodeRef,
    transform,
    transition,
  } = useSortable({
    id: optionSortableId(id),
    animateLayoutChanges: noSortableLayoutAnimation,
  });

  const { isFocused, ref } = useFocusTarget<HTMLDivElement>(
    'params',
    name,
    occurrenceIndex,
  );

  const className = [
    optionRowClass(isSelected, isDragging),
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
      onClick={() => onSelect(id)}
      ref={setRefs}
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      <DragHandle
        aria-label={`Drag ${name || 'option'}`}
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
      />
      {showWarning && <StatusDot severity="warning" />}
      <span className={OPTION_ROW_NAME}>{name || '(unnamed)'}</span>
      <span className={OPTION_CHIP}>{getOptionType(option)}</span>
    </div>
  );
};
