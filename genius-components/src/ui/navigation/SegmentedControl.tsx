import type { ReactElement, ReactNode } from 'react';

export interface SegmentedControlOption<Value extends string = string> {
  disabled?: boolean;
  label: ReactNode;
  title?: string;
  value: Value;
}

export type SegmentedControlSize = 'compact' | 'default';

export type SegmentedControlTone = 'accent' | 'surface';

export type SegmentedControlVariant = 'bar' | 'pill';

export interface SegmentedControlProps<Value extends string = string> {
  'aria-label'?: string;
  fullWidth?: boolean;
  monospace?: boolean;
  onChange: (value: Value) => void;
  options: SegmentedControlOption<Value>[];
  size?: SegmentedControlSize;
  tone?: SegmentedControlTone;
  value: Value;
  variant?: SegmentedControlVariant;
}

const BAR_TAB_CLASSES =
  'inline-flex flex-1 -mb-px cursor-pointer items-center justify-center gap-3 rounded-t-sm border border-b-0 border-transparent bg-transparent px-4 py-3 text-sm font-semibold tracking-[0.01em] text-text-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50 not-aria-selected:enabled:hover:text-text enabled:aria-selected:border-border enabled:aria-selected:bg-surface enabled:aria-selected:text-text';

const PILL_TAB_BASE_CLASSES =
  'inline-flex cursor-pointer items-center gap-3 rounded-sm border-none bg-transparent text-sm font-semibold tracking-[0.01em] text-text-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50 not-aria-selected:enabled:hover:text-text';

const PILL_SIZE_CLASSES: Record<SegmentedControlSize, string> = {
  compact: 'px-4 py-2',
  default: 'px-5 py-3',
};

const PILL_TONE_CLASSES: Record<SegmentedControlTone, string> = {
  accent:
    'enabled:aria-selected:bg-accent enabled:aria-selected:text-accent-contrast',
  surface:
    'enabled:aria-selected:bg-surface enabled:aria-selected:text-text enabled:aria-selected:shadow-raised',
};

export const SegmentedControl = <Value extends string>({
  'aria-label': ariaLabel,
  fullWidth = false,
  monospace = false,
  onChange,
  options,
  size = 'default',
  tone = 'accent',
  value,
  variant = 'pill',
}: SegmentedControlProps<Value>): ReactElement => {
  const isBar = variant === 'bar';

  const wrapperClassName = isBar
    ? 'segmented-control--bar flex flex-none gap-2 border-b border-border bg-surface-alt px-3 pt-3'
    : `${fullWidth ? 'flex' : 'inline-flex'} gap-1 rounded-md border border-border bg-surface-sunken p-2`;

  const fontFamilyClassName = monospace
    ? '[font-family:monospace]'
    : '[font-family:inherit]';

  const tabClassName = isBar
    ? `${BAR_TAB_CLASSES} ${fontFamilyClassName}`
    : `${PILL_TAB_BASE_CLASSES} ${PILL_SIZE_CLASSES[size]} ${PILL_TONE_CLASSES[tone]} ${fontFamilyClassName}${fullWidth ? ' flex-1' : ''}`;

  return (
    <div aria-label={ariaLabel} className={wrapperClassName} role="tablist">
      {options.map((option) => (
        <button
          aria-selected={option.value === value}
          className={tabClassName}
          disabled={option.disabled}
          key={option.value}
          onClick={() => onChange(option.value)}
          role="tab"
          title={option.title}
          type="button"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
};
