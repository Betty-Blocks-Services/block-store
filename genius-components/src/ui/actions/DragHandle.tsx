import {
  forwardRef,
  type ButtonHTMLAttributes,
  type ForwardedRef,
  type ReactElement,
} from 'react';

import { DragHandleIcon } from '../icons/Icons';

export interface DragHandleProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  'aria-label': string;
  placeholder?: boolean;
}

const DRAG_HANDLE_BASE =
  'inline-flex h-7 w-7 flex-none items-center justify-center rounded-sm border-0 bg-transparent text-text-secondary transition-colors [touch-action:none] cursor-grab hover:bg-surface-alt hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:cursor-grabbing';

const DRAG_HANDLE_PLACEHOLDER =
  'inline-flex h-7 w-7 flex-none items-center justify-center pointer-events-none opacity-0';

const renderDragHandle = (
  { className = '', placeholder = false, ...rest }: DragHandleProps,
  ref: ForwardedRef<HTMLButtonElement>,
): ReactElement => {
  if (placeholder) {
    return (
      <span
        aria-hidden="true"
        className={`${DRAG_HANDLE_PLACEHOLDER} ${className}`}
      />
    );
  }

  return (
    <button
      className={`${DRAG_HANDLE_BASE} ${className}`}
      ref={ref}
      type="button"
      {...rest}
    >
      <DragHandleIcon className="h-[14px] w-[14px]" />
    </button>
  );
};

export const DragHandle = forwardRef(renderDragHandle);
DragHandle.displayName = 'DragHandle';
