import { useEffect, useRef, useState, type ReactElement } from 'react';

import { useDebouncedFieldValue } from '@/lib/fields';
import {
  getOptionName,
  type NormalizedOptions,
  type OptionObject,
} from '@/lib/options/normalizedOptions';
import { StatusDot } from '@/ui';
import {
  getOptionDescription,
  getOptionLabel,
  getOptionRest,
  getOptionType,
  patchOptionFields,
  patchOptionRest,
  type OptionFields,
} from './optionFields';
import {
  clampPosition,
  findContainerOfOption,
  isNameTaken,
} from './optionLookup';
import { OPTION_CHIP } from './optionStyles';
import { OptionAdvancedEditor } from './OptionAdvancedEditor';

export type PendingFocusField = 'label' | 'name';

const FIELD_LABEL_TEXT =
  'text-xs font-semibold tracking-[0.04em] text-text-secondary uppercase';

const DETAIL_FIELD = 'flex min-w-0 flex-col gap-2';

const PLACEMENT_FIELD = `${DETAIL_FIELD} w-[200px]`;

const FIELD_CONTROL_BASE =
  'w-full rounded-sm border bg-surface px-4 py-3 text-sm text-text';

const fieldControlClass = (isInvalid = false): string =>
  `${FIELD_CONTROL_BASE} ${isInvalid ? 'border-danger' : 'border-border'}`;

export interface OptionDetailFormProps {
  isVisible?: boolean;
  layout: NormalizedOptions;
  onFocusHandled: () => void;
  onMoveToContainer: (id: string, containerId: string) => void;
  onRemoveOption: (id: string) => void;
  onReorderPosition: (id: string, targetIndex: number) => void;
  onUpdate: (
    id: string,
    apply: (current: OptionObject) => OptionObject,
  ) => void;
  option: OptionObject;
  optionId: string;
  pendingFocusField: PendingFocusField | null;
  warningMessages: string[];
}

export const OptionDetailForm = ({
  isVisible = true,
  layout,
  onFocusHandled,
  onMoveToContainer,
  onRemoveOption,
  onReorderPosition,
  onUpdate,
  option,
  optionId,
  pendingFocusField,
  warningMessages,
}: OptionDetailFormProps): ReactElement => {
  const currentFields: OptionFields = {
    description: getOptionDescription(option),
    label: getOptionLabel(option),
    name: getOptionName(option),
    type: getOptionType(option),
  };
  const currentRest = getOptionRest(option);

  const [nameDraft, setNameDraft] = useState(currentFields.name);

  // Render-time resync (React's "adjusting state when props change" pattern):
  // the ref remembers what we last synced from, so an external prop change
  // (e.g. a revert) overwrites an in-progress, uncommitted edit immediately,
  // without the extra render an effect-based sync would introduce.
  const lastSyncedNameRef = useRef({ name: currentFields.name, optionId });
  if (
    lastSyncedNameRef.current.optionId !== optionId ||
    lastSyncedNameRef.current.name !== currentFields.name
  ) {
    lastSyncedNameRef.current = { name: currentFields.name, optionId };
    setNameDraft(currentFields.name);
  }

  const nameRef = useRef<HTMLInputElement>(null);
  const labelRef = useRef<HTMLInputElement>(null);
  const advancedFlushRef = useRef<(() => void) | undefined>(undefined);

  const currentContainer = findContainerOfOption(layout, optionId);
  const memberCount = currentContainer?.memberIds.length ?? 0;
  const currentPosition = currentContainer
    ? currentContainer.memberIds.indexOf(optionId) + 1
    : 0;

  const [positionDraft, setPositionDraft] = useState(String(currentPosition));

  const lastSyncedPositionRef = useRef(currentPosition);
  if (lastSyncedPositionRef.current !== currentPosition) {
    lastSyncedPositionRef.current = currentPosition;
    setPositionDraft(String(currentPosition));
  }

  useEffect(() => {
    if (!pendingFocusField) {
      return;
    }

    const targetRef = pendingFocusField === 'name' ? nameRef : labelRef;
    targetRef.current?.focus();
    targetRef.current?.select();
    onFocusHandled();
  }, [onFocusHandled, pendingFocusField]);

  const commitFields = (
    patch: Partial<Pick<OptionFields, 'description' | 'label' | 'type'>>,
  ): void => {
    advancedFlushRef.current?.();

    onUpdate(optionId, (current) => patchOptionFields(current, patch));
  };

  const labelField = useDebouncedFieldValue(currentFields.label, (label) =>
    commitFields({ label }),
  );
  const typeField = useDebouncedFieldValue(currentFields.type, (type) =>
    commitFields({ type }),
  );
  const descriptionField = useDebouncedFieldValue(
    currentFields.description,
    (description) => commitFields({ description }),
  );

  const nameCollides = isNameTaken(layout, nameDraft, optionId);

  const commitName = (): void => {
    if (nameDraft === currentFields.name) {
      return;
    }

    if (isNameTaken(layout, nameDraft, optionId)) {
      return;
    }

    advancedFlushRef.current?.();

    onUpdate(optionId, (current) =>
      patchOptionFields(current, { name: nameDraft }),
    );
  };

  const handleAdvancedChange = (nextRest: OptionObject): void => {
    onUpdate(optionId, (current) => patchOptionRest(current, nextRest));
  };

  const commitPosition = (): void => {
    const parsed = Number.parseInt(positionDraft, 10);
    if (Number.isNaN(parsed)) {
      setPositionDraft(String(currentPosition));
      return;
    }

    const clamped = clampPosition(parsed, memberCount);
    if (clamped === currentPosition) {
      setPositionDraft(String(clamped));
      return;
    }

    onReorderPosition(optionId, clamped - 1);
  };

  return (
    <div className="flex flex-col gap-5 rounded-md border border-border bg-surface p-6">
      {warningMessages.length > 0 && (
        <div
          className="flex items-center gap-4 rounded-sm border border-warning-solid bg-warning-bg px-5 py-3 text-sm text-warning"
          role="status"
        >
          <StatusDot severity="warning" />
          <span>{warningMessages.join(' · ')}</span>
        </div>
      )}

      <h4 className="m-0 flex flex-wrap items-center gap-4 text-base">
        <span className="font-mono">
          {currentFields.name || 'Untitled option'}
        </span>
        <span className={OPTION_CHIP}>{currentFields.type}</span>
      </h4>

      <div className="grid grid-cols-3 gap-4 max-[800px]:grid-cols-2">
        <label className={DETAIL_FIELD}>
          <span className={FIELD_LABEL_TEXT}>Name</span>
          <input
            aria-invalid={nameCollides}
            className={`${fieldControlClass(nameCollides)} font-mono`}
            onBlur={commitName}
            onChange={(event) => setNameDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Enter') {
                return;
              }

              commitName();
              event.currentTarget.blur();
            }}
            ref={nameRef}
            title={
              nameCollides
                ? `An option named "${nameDraft}" already exists`
                : undefined
            }
            value={nameDraft}
          />
        </label>
        <label className={DETAIL_FIELD}>
          <span className={FIELD_LABEL_TEXT}>Label</span>
          <input
            className={fieldControlClass()}
            onBlur={labelField.flush}
            onChange={(event) => labelField.onChange(event.target.value)}
            ref={labelRef}
            value={labelField.value}
          />
        </label>
        <label className={DETAIL_FIELD}>
          <span className={FIELD_LABEL_TEXT}>Type</span>
          <input
            className={fieldControlClass()}
            list="option-types"
            onBlur={typeField.flush}
            onChange={(event) => typeField.onChange(event.target.value)}
            value={typeField.value}
          />
        </label>
        <label className={`${DETAIL_FIELD} col-span-full`}>
          <span className={FIELD_LABEL_TEXT}>Description</span>
          <input
            className={fieldControlClass()}
            onBlur={descriptionField.flush}
            onChange={(event) => descriptionField.onChange(event.target.value)}
            placeholder="Describe what this option does…"
            value={descriptionField.value}
          />
        </label>
      </div>

      <div className="border-b border-border pb-2 text-xs font-bold tracking-[0.07em] text-text-secondary uppercase">
        Placement
      </div>
      <div className="flex items-end gap-5">
        <label className={PLACEMENT_FIELD}>
          <span className={FIELD_LABEL_TEXT}>Category</span>
          <select
            className={fieldControlClass()}
            onChange={(event) =>
              onMoveToContainer(optionId, event.target.value)
            }
            value={currentContainer?.id ?? ''}
          >
            {layout.containers.map((container) => (
              <option key={container.id} value={container.id}>
                {container.label}
              </option>
            ))}
          </select>
        </label>
        <label className={PLACEMENT_FIELD}>
          <span className={FIELD_LABEL_TEXT}>Position</span>
          <input
            aria-label="Position within category"
            className={fieldControlClass()}
            max={memberCount || 1}
            min={1}
            onBlur={commitPosition}
            onChange={(event) => setPositionDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Enter') {
                return;
              }

              commitPosition();
              event.currentTarget.blur();
            }}
            type="number"
            value={positionDraft}
          />
        </label>
      </div>

      <OptionAdvancedEditor
        flushRef={advancedFlushRef}
        isVisible={isVisible}
        onChange={handleAdvancedChange}
        value={currentRest}
      />

      <div className="flex justify-end">
        <button
          className="cursor-pointer border-0 bg-transparent p-0 text-sm font-[550] text-danger"
          onClick={() => onRemoveOption(optionId)}
          type="button"
        >
          Remove option
        </button>
      </div>
    </div>
  );
};
