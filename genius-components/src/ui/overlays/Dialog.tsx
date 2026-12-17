import {
  useEffect,
  useRef,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactElement,
  type ReactNode,
} from 'react';

import { Portal } from './Portal';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

const getFocusableElements = (container: HTMLElement): HTMLElement[] =>
  Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));

export interface DialogProps {
  children: ReactNode;
  onClose: () => void;
  open: boolean;
}

export const Dialog = ({
  children,
  onClose,
  open,
}: DialogProps): ReactElement | null => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const previouslyFocusedElementRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return undefined;

    previouslyFocusedElementRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    dialogRef.current?.focus();

    return () => {
      previouslyFocusedElementRef.current?.focus();
    };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (event: globalThis.KeyboardEvent): void => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose, open]);

  if (!open) return null;

  const handleTabKeyDown = (event: ReactKeyboardEvent): void => {
    if (event.key !== 'Tab' || !dialogRef.current) return;

    const focusableElements = getFocusableElements(dialogRef.current);
    if (focusableElements.length === 0) return;

    const first = focusableElements[0];
    const last = focusableElements[focusableElements.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
      return;
    }

    if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <Portal>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-overlay"
        onClick={onClose}
        role="presentation"
      >
        <div
          aria-modal="true"
          className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-md bg-surface text-text shadow-overlay outline-none"
          onClick={(event) => event.stopPropagation()}
          onKeyDown={handleTabKeyDown}
          ref={dialogRef}
          role="dialog"
          tabIndex={-1}
        >
          {children}
        </div>
      </div>
    </Portal>
  );
};

export const DialogTitle = ({
  children,
}: {
  children: ReactNode;
}): ReactElement => (
  <h2 className="px-8 pt-6 text-lg font-semibold">{children}</h2>
);

export const DialogContent = ({
  children,
}: {
  children: ReactNode;
}): ReactElement => (
  <div className="px-8 py-4 text-sm text-text-secondary">{children}</div>
);

export const DialogActions = ({
  children,
}: {
  children: ReactNode;
}): ReactElement => (
  <div className="flex justify-end gap-3 px-8 pb-6 pt-2">{children}</div>
);

export interface DialogTextFieldProps
  extends Omit<HTMLAttributes<HTMLInputElement>, 'onChange'> {
  onChange: (value: string) => void;
  value: string;
}

export const DialogTextField = ({
  autoFocus = false,
  className = '',
  onChange,
  value,
  ...rest
}: DialogTextFieldProps): ReactElement => (
  <input
    autoFocus={autoFocus}
    className={`mt-3 w-full rounded-sm border border-border bg-surface px-4 py-3 text-sm text-text outline-none focus:border-accent ${className}`}
    onChange={(event) => onChange(event.target.value)}
    value={value}
    {...rest}
  />
);
