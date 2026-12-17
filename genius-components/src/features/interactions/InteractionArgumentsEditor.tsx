import { useState, type ReactElement } from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';

import { restrictToVerticalAxis } from '@/lib/dnd';
import type { Interaction } from '@/shared';
import { addArgument, removeArgument } from './interactionModel';
import { InteractionArgumentRow } from './InteractionArgumentRow';
import { reconcileRowIds, reorderRowsInLockstep } from './reorderList';

const createArgumentRowId = (): string => crypto.randomUUID();

export interface InteractionArgumentsEditorProps {
  interaction: Interaction;
  onChange: (next: Interaction) => void;
}

export const InteractionArgumentsEditor = ({
  interaction,
  onChange,
}: InteractionArgumentsEditorProps): ReactElement => {
  const [rowIds, setRowIds] = useState<string[]>(() =>
    interaction.arguments.map(() => createArgumentRowId()),
  );

  if (rowIds.length !== interaction.arguments.length) {
    setRowIds(
      reconcileRowIds(
        rowIds,
        interaction.arguments.length,
        createArgumentRowId,
      ),
    );
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const handleAddArgument = (): void => {
    setRowIds((ids) => [...ids, createArgumentRowId()]);
    onChange(addArgument(interaction));
  };

  const handleRemoveArgument = (index: number): void => {
    setRowIds((ids) => ids.filter((_id, i) => i !== index));
    onChange(removeArgument(interaction, index));
  };

  const handleDragEnd = (event: DragEndEvent): void => {
    if (!event.over) return;

    const fromIndex = rowIds.indexOf(String(event.active.id));
    const toIndex = rowIds.indexOf(String(event.over.id));

    if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) return;

    const reordered = reorderRowsInLockstep(
      interaction.arguments,
      rowIds,
      fromIndex,
      toIndex,
    );

    setRowIds(reordered.rowIds);
    onChange({ ...interaction, arguments: reordered.items });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold uppercase tracking-[0.13em] text-text-secondary">
          Arguments
        </p>
        <button
          className="cursor-pointer rounded-sm border border-accent bg-accent px-4 py-2 text-sm text-accent-contrast"
          onClick={handleAddArgument}
          type="button"
        >
          + Add argument
        </button>
      </div>

      {interaction.arguments.length === 0 && (
        <p className="m-0 rounded-md border border-border bg-surface p-5 text-sm text-text-secondary">
          No arguments yet.
        </p>
      )}

      <DndContext
        modifiers={[restrictToVerticalAxis]}
        onDragEnd={handleDragEnd}
        sensors={sensors}
      >
        <SortableContext items={rowIds} strategy={verticalListSortingStrategy}>
          <div className="flex flex-col gap-3">
            {interaction.arguments.map((_argument, index) => (
              <InteractionArgumentRow
                index={index}
                interaction={interaction}
                key={rowIds[index]}
                onChange={onChange}
                onRemove={() => handleRemoveArgument(index)}
                rowId={rowIds[index]}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
};
