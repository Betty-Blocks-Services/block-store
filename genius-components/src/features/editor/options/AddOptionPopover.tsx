import { useRef, useState, type KeyboardEvent, type ReactElement } from 'react';

import type { OptionsContainer } from '@/lib/options/normalizedOptions';

const FIELD_LABEL =
  'text-xs font-semibold tracking-[0.04em] text-text-secondary uppercase';

const FIELD_CONTROL_BASE =
  'w-full rounded-sm border bg-surface-sunken px-4 py-3 text-sm text-text focus:bg-surface focus:outline-none';

const fieldControlClass = (isInvalid: boolean): string =>
  isInvalid
    ? `${FIELD_CONTROL_BASE} border-danger shadow-[0_0_0_3px_var(--color-danger-bg)]`
    : `${FIELD_CONTROL_BASE} border-border focus:border-accent focus:shadow-[0_0_0_3px_var(--color-focus-highlight-bg)]`;

export interface AddOptionPopoverProps {
  containers: OptionsContainer[];
  defaultContainerId: string;
  isNameTaken: (name: string) => boolean;
  onCreate: (name: string, containerId: string) => void;
}

export const AddOptionPopover = ({
  containers,
  defaultContainerId,
  isNameTaken,
  onCreate,
}: AddOptionPopoverProps): ReactElement => {
  const [name, setName] = useState('');
  const [containerId, setContainerId] = useState(defaultContainerId);
  const [isTouched, setIsTouched] = useState(false);

  const nameRef = useRef<HTMLInputElement>(null);
  const createButtonRef = useRef<HTMLButtonElement>(null);

  const trimmedName = name.trim();
  const isEmpty = trimmedName === '';
  const isDuplicate = !isEmpty && isNameTaken(trimmedName);
  const isValid = !isEmpty && !isDuplicate;
  const showDanger = isDuplicate || (isTouched && isEmpty);

  const getNameHint = (): string | undefined => {
    if (isDuplicate) {
      return `An option named "${trimmedName}" already exists`;
    }

    if (showDanger) {
      return 'Name is required';
    }

    return undefined;
  };

  const submit = (): void => {
    if (!isValid) {
      return;
    }

    onCreate(trimmedName, containerId);
  };

  const handleNameKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key !== 'Enter') {
      return;
    }

    event.preventDefault();
    setIsTouched(true);
    submit();
  };

  const handleTrapTab = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key !== 'Tab') {
      return;
    }

    if (event.shiftKey && document.activeElement === nameRef.current) {
      event.preventDefault();
      createButtonRef.current?.focus();
      return;
    }

    if (!event.shiftKey && document.activeElement === createButtonRef.current) {
      event.preventDefault();
      nameRef.current?.focus();
    }
  };

  const nameHint = getNameHint();

  return (
    <div
      aria-label="Add option"
      className="absolute top-[calc(100%+6px)] right-0 z-20 flex w-[244px] flex-col gap-4 rounded-md border border-border bg-surface p-5 shadow-popover"
      onKeyDown={handleTrapTab}
      role="dialog"
    >
      <label className="flex flex-col gap-2">
        <span className={FIELD_LABEL}>Name</span>
        <input
          aria-invalid={showDanger}
          autoFocus
          className={`${fieldControlClass(showDanger)} font-mono`}
          onBlur={() => setIsTouched(true)}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={handleNameKeyDown}
          ref={nameRef}
          title={nameHint}
          value={name}
        />
      </label>
      {nameHint && (
        <p className="-mt-[0.2rem] mx-0 mb-0 text-xs text-danger">{nameHint}</p>
      )}
      <label className="flex flex-col gap-2">
        <span className={FIELD_LABEL}>Category</span>
        <select
          className={fieldControlClass(false)}
          onChange={(event) => setContainerId(event.target.value)}
          value={containerId}
        >
          {containers.map((container) => (
            <option key={container.id} value={container.id}>
              {container.label}
            </option>
          ))}
        </select>
      </label>
      <div className="flex items-center justify-between gap-4">
        <span className="font-mono text-xs text-text-secondary">↵ create</span>
        <button
          className="cursor-pointer rounded-sm border-0 bg-accent px-5 py-3 text-sm font-semibold text-accent-contrast disabled:cursor-default disabled:opacity-50"
          disabled={!isValid}
          onClick={submit}
          ref={createButtonRef}
          type="button"
        >
          Create
        </button>
      </div>
    </div>
  );
};
