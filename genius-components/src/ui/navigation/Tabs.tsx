import type { ReactElement } from 'react';

import { StatusDot, type StatusDotSeverity } from '../feedback/StatusDot';

const TAB_BASE_CLASSES =
  'inline-flex shrink-0 cursor-pointer items-center gap-3 whitespace-nowrap border-none border-b-2 bg-transparent px-6 py-5 font-medium [font-family:inherit] hover:text-text max-[600px]:px-5 max-[600px]:text-base';

const TAB_ACTIVE_CLASSES: Record<'active' | 'inactive', string> = {
  active: 'border-accent text-accent',
  inactive: 'border-transparent text-text-secondary',
};

export interface TabItem<Id extends string = string> {
  id: Id;
  label: string;
  severity?: StatusDotSeverity;
}

export interface TabsProps<Id extends string = string> {
  activeId: Id;
  items: TabItem<Id>[];
  onSelect: (id: Id) => void;
}

export const Tabs = <Id extends string>({
  activeId,
  items,
  onSelect,
}: TabsProps<Id>): ReactElement => (
  <div
    className="flex gap-2 overflow-x-auto border-b border-border bg-surface px-8 [scrollbar-width:none] max-[600px]:px-5 [&::-webkit-scrollbar]:hidden"
    role="tablist"
  >
    {items.map((item) => (
      <button
        aria-selected={item.id === activeId}
        className={`${TAB_BASE_CLASSES} ${TAB_ACTIVE_CLASSES[item.id === activeId ? 'active' : 'inactive']}`}
        key={item.id}
        onClick={() => onSelect(item.id)}
        role="tab"
        type="button"
      >
        {item.label}
        {item.severity && <StatusDot severity={item.severity} />}
      </button>
    ))}
  </div>
);
