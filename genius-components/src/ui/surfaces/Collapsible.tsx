import type { ReactElement, ReactNode } from 'react';

import { ChevronDownIcon } from '../icons/Icons';

export interface CollapsibleProps {
  children: ReactNode;
  defaultOpen?: boolean;
  title: string;
}

export const Collapsible = ({
  children,
  defaultOpen = false,
  title,
}: CollapsibleProps): ReactElement => (
  <details
    className="group rounded-md border border-border bg-surface"
    open={defaultOpen}
  >
    <summary className="flex list-none items-center justify-between gap-2 px-6 py-4 text-sm font-semibold text-text [&::-webkit-details-marker]:hidden">
      {title}
      <ChevronDownIcon className="h-4 w-4 shrink-0 text-text-secondary transition-transform duration-150 group-open:rotate-180" />
    </summary>
    <div className="px-6 pb-6">{children}</div>
  </details>
);
