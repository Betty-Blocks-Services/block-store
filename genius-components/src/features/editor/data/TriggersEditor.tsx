import { useMemo, useRef, useState, type ReactElement } from 'react';

import { parseJsonArray } from '@/lib/json/parseJson';
import { validate } from '@/lib/validation';
import { useEditorStore } from '@/stores/editorStore';
import { ValidationErrors } from '@/ui';
import type { Widget } from '@/shared';
import {
  SECTION_COUNT,
  SECTION_EMPTY,
  SECTION_EMPTY_CODE,
  SECTION_EMPTY_SUB,
  SECTION_EMPTY_TITLE,
  SECTION_HEAD,
} from '../sectionPrimitives';
import { useFocusTarget } from '../useFocusTarget';

interface TriggerChipProps {
  onRemove: () => void;
  trigger: string;
}

const TriggerChip = ({ onRemove, trigger }: TriggerChipProps): ReactElement => {
  const { isFocused, ref } = useFocusTarget<HTMLSpanElement>(
    'triggers',
    trigger,
  );

  return (
    <span
      className={`inline-flex items-center gap-3 rounded-full border border-border bg-surface-sunken py-2 pr-2 pl-5 font-mono text-base leading-none font-medium text-text ${isFocused ? 'focus-highlight' : ''}`}
      ref={ref}
    >
      {trigger}
      <button
        aria-label={`Remove ${trigger}`}
        className="grid h-[18px] w-[18px] cursor-pointer place-items-center rounded-full border-0 bg-transparent text-base leading-none text-text-secondary hover:bg-danger-bg hover:text-danger"
        onClick={onRemove}
        type="button"
      >
        ×
      </button>
    </span>
  );
};

interface TriggerAddFieldProps {
  existingTriggers: string[];
  onAdd: (name: string) => void;
}

const TriggerAddField = ({
  existingTriggers,
  onAdd,
}: TriggerAddFieldProps): ReactElement => {
  const [name, setName] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const commit = (): void => {
    const trimmedName = name.trim();
    if (!trimmedName || existingTriggers.includes(trimmedName)) return;

    onAdd(trimmedName);
    setName('');
    inputRef.current?.focus();
  };

  return (
    <span className="inline-flex items-center gap-3 rounded-full border border-dashed border-border py-2 pr-2 pl-5">
      <input
        aria-label="New trigger name"
        autoFocus
        className="w-32 border-0 bg-transparent px-0 py-1 font-mono text-base leading-[1.2] font-medium text-text focus:outline-none"
        onChange={(event) => setName(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return;
          event.preventDefault();
          commit();
        }}
        placeholder="EventName…"
        ref={inputRef}
        value={name}
      />
      <button
        aria-label="Add trigger"
        className="h-5 w-5 cursor-pointer rounded-full border-0 bg-accent text-base leading-none text-accent-contrast"
        onClick={commit}
        type="button"
      >
        +
      </button>
    </span>
  );
};

export interface TriggersEditorProps {
  draft: Widget;
}

export const TriggersEditor = ({
  draft,
}: TriggersEditorProps): ReactElement => {
  const setDraftField = useEditorStore((state) => state.setDraftField);

  const triggers = useMemo(
    () => parseJsonArray<string>(draft.triggers),
    [draft],
  );
  const errors = useMemo(
    () => validate('triggers', draft.triggers, { widget: draft }).errors,
    [draft],
  );

  const commit = (next: string[]): void => {
    setDraftField('triggers', JSON.stringify(next, null, 2));
  };

  if (!triggers) {
    return (
      <div className="flex flex-col gap-4">
        <div className={SECTION_HEAD}>
          <h3>Triggers</h3>
        </div>
        <ValidationErrors errors={errors} />
      </div>
    );
  }

  const addTrigger = (name: string): void => commit([...triggers, name]);
  const removeTrigger = (index: number): void =>
    commit(triggers.filter((_, candidateIndex) => candidateIndex !== index));

  return (
    <div className="flex flex-col gap-4">
      <div className={SECTION_HEAD}>
        <h3>Triggers</h3>
        <span className={SECTION_COUNT}>{triggers.length}</span>
      </div>
      <ValidationErrors errors={errors} />
      {triggers.length === 0 ? (
        <div className={SECTION_EMPTY}>
          <p className={SECTION_EMPTY_TITLE}>No triggers yet</p>
          <p className={SECTION_EMPTY_SUB}>
            Triggers are event names the component can emit, like{' '}
            <code className={SECTION_EMPTY_CODE}>Click</code> or{' '}
            <code className={SECTION_EMPTY_CODE}>Change</code>.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <TriggerAddField existingTriggers={triggers} onAdd={addTrigger} />
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-4">
          {triggers.map((trigger, index) => (
            <TriggerChip
              key={trigger}
              onRemove={() => removeTrigger(index)}
              trigger={trigger}
            />
          ))}
          <TriggerAddField existingTriggers={triggers} onAdd={addTrigger} />
        </div>
      )}
    </div>
  );
};
