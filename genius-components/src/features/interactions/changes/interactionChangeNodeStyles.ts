import type { InteractionChangeKind } from './types';

export const CHANGE_ROW =
  'flex w-full min-w-0 items-center gap-4 rounded-sm px-4 py-2';

export const CHANGE_KIND_BASE =
  'w-[0.9rem] flex-none text-center font-mono font-bold';

export const CHANGE_LABEL = 'max-w-[45%] shrink-0 truncate text-base text-text';

export const CHANGE_BEFORE_AFTER =
  'flex min-w-0 flex-[1_1_auto] items-center gap-3 overflow-hidden font-mono text-sm';

export const CHANGE_VALUE_OLD =
  'min-w-0 shrink truncate text-danger line-through';

export const CHANGE_VALUE_NEW = 'min-w-0 shrink truncate text-success';

export const CHANGE_ARROW = 'shrink-0 text-text-secondary';

export const CHANGE_TAG_BASE =
  'flex-none rounded-sm px-3 py-1 text-xs font-bold tracking-[0.02em] uppercase';

export const CHANGE_NODE_CHILDREN = 'ml-[0.5rem] border-l border-border pl-6';

export const CHANGE_REVERT_BUTTON =
  'grid h-[22px] w-[22px] flex-none place-items-center rounded-sm border border-transparent bg-transparent text-sm text-text-secondary opacity-100 transition-opacity duration-150 hover:border-accent hover:text-accent';

const KIND_TEXT_CLASSES: Record<InteractionChangeKind, string> = {
  added: 'text-success',
  modified: 'text-warning',
  reordered: 'text-accent',
  removed: 'text-danger',
};

export const changeKindTextClass = (kind: InteractionChangeKind): string =>
  KIND_TEXT_CLASSES[kind];

const KIND_TAG_CLASSES: Record<InteractionChangeKind, string> = {
  added: 'bg-success-bg text-success',
  modified: 'bg-warning-bg text-warning',
  reordered: 'bg-info-bg text-accent',
  removed: 'bg-danger-bg text-danger',
};

export const changeKindTagClass = (kind: InteractionChangeKind): string =>
  KIND_TAG_CLASSES[kind];

const KIND_DELTA_CLASSES: Record<InteractionChangeKind, string> = {
  added: 'bg-success-bg text-success',
  modified: 'bg-warning-bg text-warning',
  reordered: 'bg-info-bg text-accent',
  removed: 'bg-danger-bg text-danger',
};

export const changeKindDeltaClass = (kind: InteractionChangeKind): string =>
  KIND_DELTA_CLASSES[kind];
