import type { ChangeKind } from '@/lib/changes';

export const CHANGE_ROW =
  'group flex w-full min-w-0 cursor-pointer items-center gap-4 rounded-sm px-4 py-3 hover:bg-surface-alt focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-accent';

export const CHANGE_NODE_CHILDREN = 'ml-[0.5rem] border-l border-border pl-6';

export const CHANGE_CHEVRON_SPACE = 'h-3 w-3 flex-none';

const CHANGE_CHEVRON_BASE = `${CHANGE_CHEVRON_SPACE} block before:block before:text-xs before:text-text-secondary`;

export const changeChevronClass = (isOpen: boolean): string =>
  `${CHANGE_CHEVRON_BASE} ${isOpen ? "before:content-['▾']" : "before:content-['▸']"}`;

export const CHANGE_SPACER = 'flex-1';

export const CHANGE_COUNT =
  'flex-none rounded-full bg-surface-sunken px-4 py-1 text-xs font-bold text-text-secondary';

export const CHANGE_NODE_BADGE =
  'grid h-[1rem] min-w-[1rem] flex-none place-items-center rounded-sm border border-transparent px-2 font-mono text-xs font-bold';

export const CHANGE_NODE_BADGE_ERROR = 'border-danger bg-danger-bg text-danger';

export const CHANGE_NODE_BADGE_WARNING =
  'border-warning bg-warning-bg text-warning';

const CHANGE_ACTION_BTN_BASE =
  'grid h-[22px] w-[22px] flex-none place-items-center rounded-sm border border-transparent bg-transparent text-sm text-text-secondary transition-opacity duration-150';

type ChangeActionVariant = 'default' | 'revert';

export const changeActionButtonClass = (
  variant: ChangeActionVariant,
): string =>
  variant === 'revert'
    ? `${CHANGE_ACTION_BTN_BASE} opacity-100 hover:border-accent hover:text-accent`
    : `${CHANGE_ACTION_BTN_BASE} opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 hover:border-border hover:bg-surface-sunken hover:text-text`;

export const CHANGE_BEFORE_AFTER =
  'flex min-w-0 flex-[1_1_auto] items-center gap-3 overflow-hidden font-mono text-sm';

export const CHANGE_VALUE_OLD =
  'min-w-0 shrink truncate text-danger line-through';

export const CHANGE_VALUE_NEW = 'min-w-0 shrink truncate text-success';

export const CHANGE_ARROW = 'shrink-0 text-text-secondary';

export const CHANGE_LABEL = 'max-w-[45%] shrink-0 truncate text-base text-text';

export const CHANGE_LABEL_DETAIL =
  'ml-[0.4rem] font-mono text-sm not-italic text-text-secondary';

export const CHANGE_TAG_BASE =
  'flex-none rounded-sm px-3 py-1 text-xs font-bold tracking-[0.02em] uppercase';

export const CHANGE_KIND_BASE =
  'w-[0.9rem] flex-none text-center font-mono font-bold';

const KIND_TEXT_CLASSES: Record<ChangeKind, string> = {
  added: 'text-success',
  modified: 'text-warning',
  moved: 'text-info-text',
  reordered: 'text-accent',
  removed: 'text-danger',
};

export const changeKindTextClass = (kind: ChangeKind): string =>
  KIND_TEXT_CLASSES[kind];

const KIND_TAG_CLASSES: Record<ChangeKind, string> = {
  added: 'bg-success-bg text-success',
  modified: 'bg-warning-bg text-warning',
  moved: 'bg-info-bg text-info-text',
  reordered: 'bg-info-bg text-accent',
  removed: 'bg-danger-bg text-danger',
};

export const changeKindTagClass = (kind: ChangeKind): string =>
  KIND_TAG_CLASSES[kind];

const KIND_AGGREGATE_CLASSES: Record<ChangeKind, string> = {
  added: 'bg-success',
  modified: 'bg-warning-solid',
  moved: 'bg-info-text',
  reordered: 'bg-accent',
  removed: 'bg-danger',
};

export const changeKindAggregateClass = (kind: ChangeKind): string =>
  KIND_AGGREGATE_CLASSES[kind];

const KIND_DELTA_CLASSES: Partial<Record<ChangeKind, string>> = {
  added: 'bg-success-bg text-success',
  modified: 'bg-warning-bg text-warning',
  removed: 'bg-danger-bg text-danger',
};

export const changeKindDeltaClass = (kind: ChangeKind): string =>
  KIND_DELTA_CLASSES[kind] ?? '';
