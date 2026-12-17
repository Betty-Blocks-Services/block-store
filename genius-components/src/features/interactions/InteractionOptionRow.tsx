import { useState, type ReactElement } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import { noSortableLayoutAnimation } from '@/lib/dnd';
import { useDebouncedFieldValue } from '@/lib/fields';
import { DragHandle, InlineEditable, TextInput } from '@/ui';
import type { Interaction, InteractionOption } from '@/shared';
import {
  canRenameOption,
  removeOption,
  renameOption,
  updateOptionField,
  updateOptionMetaType,
  type InteractionUpdater,
} from './interactionModel';
import { INTERACTION_OPTION_FLAGS } from './interactionOptionFlags';
import { interactionSortableRowClass } from './interactionDragStyles';
import { resolveOptionNameCommit } from './interactionOptionRowLogic';

interface OptionNameFieldProps {
  isValid: (candidate: string) => boolean;
  onCommit: (name: string) => void;
  value: string;
}

const OptionNameField = ({
  isValid,
  onCommit,
  value,
}: OptionNameFieldProps): ReactElement => {
  const [draftValue, setDraftValue] = useState(value);

  const commit = (): void => {
    const nextName = resolveOptionNameCommit(draftValue, value, isValid);

    if (nextName === null) {
      setDraftValue(value);
      return;
    }

    onCommit(nextName);
  };

  return (
    <div className="flex flex-col gap-2">
      <label className="text-base font-medium text-text-secondary">Name</label>
      <TextInput
        onBlur={commit}
        onChange={(event) => setDraftValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur();
        }}
        value={draftValue}
      />
    </div>
  );
};

export interface InteractionOptionRowProps {
  interaction: Interaction;
  onChange: (apply: InteractionUpdater) => void;
  option: InteractionOption;
}

export const InteractionOptionRow = ({
  interaction,
  onChange,
  option,
}: InteractionOptionRowProps): ReactElement => {
  const {
    attributes,
    isDragging,
    listeners,
    setActivatorNodeRef,
    setNodeRef,
    transform,
    transition,
  } = useSortable({
    id: option.name,
    animateLayoutChanges: noSortableLayoutAnimation,
  });

  const typeField = useDebouncedFieldValue(option.meta.type, (type) =>
    onChange((current) => updateOptionMetaType(current, option.name, type)),
  );

  return (
    <div
      className={`flex flex-1 items-stretch gap-4 rounded-md border border-border bg-surface p-5 ${interactionSortableRowClass(isDragging)}`}
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      <DragHandle
        aria-label={`Drag ${option.name}`}
        className="self-center"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
      />
      <div className="flex flex-1 flex-col gap-4">
        <div className="grid grid-cols-2 gap-4">
          <OptionNameField
            isValid={(candidate) =>
              canRenameOption(interaction, option.name, candidate)
            }
            onCommit={(nextName) =>
              onChange((current) =>
                renameOption(current, option.name, nextName),
              )
            }
            value={option.name}
          />
          <InlineEditable
            label="Label"
            setValue={(label) =>
              onChange((current) =>
                updateOptionField(current, option.name, { label }),
              )
            }
            value={option.label}
          />
        </div>
        <InlineEditable
          label="Info"
          setValue={(info) =>
            onChange((current) =>
              updateOptionField(current, option.name, { info }),
            )
          }
          value={option.info}
        />
        <div className="grid grid-cols-[1fr_auto] items-end gap-4">
          <div className="flex flex-col gap-2">
            <label className="text-base font-medium text-text-secondary">
              Type
            </label>
            <TextInput
              onBlur={typeField.flush}
              onChange={(event) => typeField.onChange(event.target.value)}
              value={typeField.value}
            />
          </div>
          <div className="flex flex-col gap-2 pb-3">
            {INTERACTION_OPTION_FLAGS.map(({ changeId, label, read, set }) => (
              <label
                className="flex items-center gap-2 text-sm text-text"
                key={changeId}
              >
                <input
                  checked={read(option) ?? false}
                  onChange={(event) =>
                    onChange((current) =>
                      set(current, option.name, event.target.checked),
                    )
                  }
                  type="checkbox"
                />
                {label}
              </label>
            ))}
          </div>
        </div>
        <div className="flex justify-end">
          <button
            className="cursor-pointer rounded-sm border border-border bg-surface px-4 py-2 text-sm text-danger"
            onClick={() =>
              onChange((current) => removeOption(current, option.name))
            }
            type="button"
          >
            Remove option
          </button>
        </div>
      </div>
    </div>
  );
};
