import type { ReactElement } from 'react';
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
import {
  addOption,
  makeUniqueOptionName,
  type InteractionUpdater,
} from './interactionModel';
import { InteractionOptionRow } from './InteractionOptionRow';
import { moveItem } from './reorderList';

export interface InteractionOptionsEditorProps {
  interaction: Interaction;
  onChange: (apply: InteractionUpdater) => void;
}

export const InteractionOptionsEditor = ({
  interaction,
  onChange,
}: InteractionOptionsEditorProps): ReactElement => {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const optionNames = interaction.options.map((option) => option.name);

  const handleAddOption = (): void => {
    onChange((current) => {
      const existingNames = new Set(
        current.options.map((option) => option.name),
      );

      return addOption(current, makeUniqueOptionName(existingNames));
    });
  };

  const handleDragEnd = (event: DragEndEvent): void => {
    if (!event.over) return;

    const fromIndex = optionNames.indexOf(String(event.active.id));
    const toIndex = optionNames.indexOf(String(event.over.id));

    if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) return;

    onChange((current) => ({
      ...current,
      options: moveItem(current.options, fromIndex, toIndex),
    }));
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold uppercase tracking-[0.13em] text-text-secondary">
          Options
        </p>
        <button
          className="cursor-pointer rounded-sm border border-accent bg-accent px-4 py-2 text-sm text-accent-contrast"
          onClick={handleAddOption}
          type="button"
        >
          + Add option
        </button>
      </div>

      {interaction.options.length === 0 && (
        <p className="m-0 rounded-md border border-border bg-surface p-5 text-sm text-text-secondary">
          No options yet.
        </p>
      )}

      <DndContext
        modifiers={[restrictToVerticalAxis]}
        onDragEnd={handleDragEnd}
        sensors={sensors}
      >
        <SortableContext
          items={optionNames}
          strategy={verticalListSortingStrategy}
        >
          <div className="flex flex-col gap-4">
            {interaction.options.map((option) => (
              <InteractionOptionRow
                interaction={interaction}
                key={option.name}
                onChange={onChange}
                option={option}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
};
