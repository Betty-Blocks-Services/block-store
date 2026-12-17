import type { ReactElement } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import { noSortableLayoutAnimation } from '@/lib/dnd';
import { DragHandle, TextInput } from '@/ui';
import type { Interaction } from '@/shared';
import {
  isArgumentOptionDangling,
  updateArgumentField,
} from './interactionModel';
import { interactionSortableRowClass } from './interactionDragStyles';

export interface InteractionArgumentRowProps {
  index: number;
  interaction: Interaction;
  onChange: (next: Interaction) => void;
  onRemove: () => void;
  rowId: string;
}

export const InteractionArgumentRow = ({
  index,
  interaction,
  onChange,
  onRemove,
  rowId,
}: InteractionArgumentRowProps): ReactElement => {
  const argument = interaction.arguments[index];
  const isDangling = isArgumentOptionDangling(interaction, argument.option);

  const {
    attributes,
    isDragging,
    listeners,
    setActivatorNodeRef,
    setNodeRef,
    transform,
    transition,
  } = useSortable({
    id: rowId,
    animateLayoutChanges: noSortableLayoutAnimation,
  });

  return (
    <div
      className={`grid flex-1 grid-cols-[auto_auto_1fr_1fr_auto] items-end gap-4 rounded-md border border-border bg-surface p-4 ${interactionSortableRowClass(isDragging)}`}
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      <DragHandle
        aria-label={`Drag argument ${index + 1}`}
        className="self-center"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
      />
      <p className="m-0 self-center text-sm font-semibold text-text-secondary">
        Argument {index + 1}
      </p>
      <div className="flex flex-col gap-2">
        <label className="text-base font-medium text-text-secondary">
          Type
        </label>
        <TextInput
          onChange={(event) =>
            onChange(
              updateArgumentField(interaction, index, {
                type: event.target.value,
              }),
            )
          }
          value={argument.type}
        />
      </div>
      <div className="flex flex-col gap-2">
        <label className="text-base font-medium text-text-secondary">
          Option
        </label>
        <select
          className={`w-full appearance-none rounded-sm border bg-surface-alt px-4 py-3 text-base text-text outline-none transition-colors focus:border-accent ${
            isDangling ? 'border-danger' : 'border-border'
          }`}
          onChange={(event) =>
            onChange(
              updateArgumentField(interaction, index, {
                option: event.target.value,
              }),
            )
          }
          value={argument.option}
        >
          <option value="">Select an option…</option>
          {interaction.options.map((option) => (
            <option key={option.name} value={option.name}>
              {option.name}
            </option>
          ))}
          {isDangling && (
            <option value={argument.option}>{argument.option} (missing)</option>
          )}
        </select>
        {isDangling && (
          <p className="m-0 text-xs text-danger">
            This option no longer exists.
          </p>
        )}
      </div>
      <button
        className="cursor-pointer rounded-sm border border-border bg-surface px-4 py-2 text-sm text-danger"
        onClick={onRemove}
        type="button"
      >
        Remove
      </button>
    </div>
  );
};
