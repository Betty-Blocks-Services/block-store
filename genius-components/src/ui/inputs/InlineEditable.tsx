import { useState, type CSSProperties, type ReactElement } from 'react';

import { useDebouncedFieldValue } from '@/lib/fields';
import { PencilIcon } from '../icons/Icons';

const FIELD_BASE_CLASSES =
  'box-border w-full border-none bg-transparent px-5 py-4 text-text [font:inherit] leading-[1.4]';

const DISPLAY_BASE_CLASSES = `${FIELD_BASE_CLASSES} flex cursor-pointer gap-3`;

const DISPLAY_LAYOUT_CLASSES: Record<'multiline' | 'single', string> = {
  multiline: 'min-h-[4.5rem] items-start',
  single: 'min-h-[calc(1.4*1em+var(--space-4)*2)] items-center',
};

const VALUE_LAYOUT_CLASSES: Record<'multiline' | 'single', string> = {
  multiline: 'whitespace-pre-wrap',
  single: 'truncate',
};

const EMPTY_VALUE_PLACEHOLDER = ' ';

export interface InlineEditableProps {
  label?: string;
  multiline?: boolean;
  pencilClassName?: string;
  setValue: (value: string) => void;
  showEditIcon?: boolean;
  style?: CSSProperties;
  value: string;
  width?: string;
  wrapperClassName?: string;
}

export const InlineEditable = ({
  label,
  multiline = false,
  pencilClassName,
  setValue,
  showEditIcon = false,
  style,
  value,
  width,
  wrapperClassName,
}: InlineEditableProps): ReactElement => {
  const [isEditing, setIsEditing] = useState(false);
  const {
    flush,
    onChange,
    value: fieldValue,
  } = useDebouncedFieldValue(value, setValue);

  const combinedStyle = width !== undefined ? { width, ...style } : style;

  const exitEditing = (): void => {
    flush();
    setIsEditing(false);
  };

  return (
    <div className="flex min-w-0 flex-col gap-2">
      {label && (
        <label className="text-base font-medium text-text-secondary">
          {label}
        </label>
      )}
      <div
        className={`group min-w-0 overflow-hidden rounded-sm border border-border bg-surface ${wrapperClassName ?? ''}`.trim()}
      >
        {isEditing && multiline && (
          <textarea
            autoFocus
            className={`${FIELD_BASE_CLASSES} min-h-[4.5rem] resize-y`}
            onBlur={exitEditing}
            onChange={(event) => onChange(event.target.value)}
            rows={4}
            style={combinedStyle}
            value={fieldValue}
          />
        )}
        {isEditing && !multiline && (
          <input
            autoFocus
            className={`${FIELD_BASE_CLASSES} min-h-[calc(1.4*1em+var(--space-4)*2)]`}
            onBlur={exitEditing}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') exitEditing();
            }}
            style={combinedStyle}
            value={fieldValue}
          />
        )}
        {!isEditing && (
          <div
            className={`${DISPLAY_BASE_CLASSES} ${DISPLAY_LAYOUT_CLASSES[multiline ? 'multiline' : 'single']}`}
            onClick={() => setIsEditing(true)}
            style={combinedStyle}
          >
            <span
              className={
                VALUE_LAYOUT_CLASSES[multiline ? 'multiline' : 'single']
              }
            >
              {fieldValue || EMPTY_VALUE_PLACEHOLDER}
            </span>
            {showEditIcon && (
              <PencilIcon
                className={`ml-auto flex-none text-accent opacity-85 group-hover:opacity-100 group-focus-within:opacity-100 ${pencilClassName ?? 'h-[15px] w-[15px]'}`}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
};
