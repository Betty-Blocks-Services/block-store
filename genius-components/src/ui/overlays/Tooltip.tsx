import { cloneElement, useId, type ReactElement } from 'react';

export type TooltipPlacement =
  | 'bottom-center'
  | 'bottom-end'
  | 'bottom-start'
  | 'top-center'
  | 'top-end'
  | 'top-start';

export interface TooltipProps {
  children: ReactElement<{ 'aria-describedby'?: string }>;
  placement?: TooltipPlacement;
  title: string;
}

const PLACEMENT_CLASSES: Record<TooltipPlacement, string> = {
  'bottom-center': 'top-full mt-2 left-1/2 -translate-x-1/2',
  'bottom-end': 'top-full mt-2 right-0',
  'bottom-start': 'top-full mt-2 left-0',
  'top-center': 'bottom-full mb-2 left-1/2 -translate-x-1/2',
  'top-end': 'bottom-full mb-2 right-0',
  'top-start': 'bottom-full mb-2 left-0',
};

export const Tooltip = ({
  children,
  placement = 'top-center',
  title,
}: TooltipProps): ReactElement => {
  const id = useId();

  return (
    <span className="group relative inline-flex">
      {cloneElement(children, { 'aria-describedby': id })}
      <span
        className={`pointer-events-none absolute z-10 max-w-xs rounded-sm bg-text px-4 py-2 text-xs text-surface opacity-0 shadow-popover transition-opacity delay-300 group-hover:opacity-100 group-focus-within:opacity-100 ${PLACEMENT_CLASSES[placement]}`}
        id={id}
        role="tooltip"
      >
        {title}
      </span>
    </span>
  );
};
