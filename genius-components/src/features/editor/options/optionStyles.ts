export const OPTION_CHIP =
  'flex-none whitespace-nowrap rounded-sm border border-border bg-surface-sunken px-3 font-mono text-xs leading-[1rem] text-text-secondary';

export const OVERLAY_GRIP =
  'inline-flex h-7 w-7 flex-none items-center justify-center text-text-secondary';

export const OPTION_OUTLINE =
  'flex flex-col overflow-hidden rounded-md border border-border bg-surface-sunken text-sm';

const OPTION_ROW_BASE =
  'flex min-w-0 cursor-pointer items-center gap-3 border-t border-border bg-surface py-3 pr-4 pl-5';

export const optionRowClass = (isSelected: boolean, isGhost: boolean): string =>
  [
    OPTION_ROW_BASE,
    isSelected
      ? 'bg-focus-highlight-bg shadow-[inset_2px_0_0_var(--color-accent)]'
      : '',
    isGhost ? 'opacity-40' : '',
  ]
    .filter((entry) => entry !== '')
    .join(' ');

export const OPTION_ROW_DRAG_OVERLAY =
  'flex min-w-0 items-center gap-3 rounded-sm border border-accent bg-surface py-3 pr-4 pl-5 shadow-drag';

export const OPTION_ROW_NAME = 'min-w-0 flex-1 truncate font-mono text-sm';

const OPTION_CATEGORY_BASE = 'flex flex-col bg-surface';

export const optionCategoryClass = (
  isFirst: boolean,
  isGhost: boolean,
  isOver: boolean,
): string =>
  [
    OPTION_CATEGORY_BASE,
    isFirst ? '' : 'border-t border-border',
    isGhost ? 'opacity-40' : '',
    isOver ? 'shadow-[inset_0_0_0_2px_var(--color-accent)]' : '',
  ]
    .filter((entry) => entry !== '')
    .join(' ');

export const OPTION_CATEGORY_UNGROUPED_LABEL = 'italic text-text-secondary';

export const OPTION_CATEGORY_DRAG_OVERLAY =
  'flex flex-col rounded-md border border-accent bg-surface shadow-drag';

export const OPTION_CATEGORY_HEADER =
  'group/category-header flex items-center gap-3 bg-surface-alt px-4 py-3';

export const OPTION_CATEGORY_TOGGLE =
  'inline-flex items-center gap-3 border-0 bg-transparent p-0 text-sm font-[650] text-text';

export const OPTION_CATEGORY_CHEVRON = 'w-[0.7rem] text-xs text-text-secondary';

export const OPTION_CATEGORY_COUNT =
  'rounded-full border border-border bg-surface-sunken px-3 text-xs leading-5 font-semibold text-text-secondary';

export const OPTION_CATEGORY_SPACER = 'flex-1';

export const OPTION_CATEGORY_ADD =
  'whitespace-nowrap border-0 bg-transparent p-0 text-sm font-semibold text-accent';

export const OPTION_CATEGORY_REMOVE =
  'border-0 bg-transparent px-2 py-0 text-base leading-none text-danger opacity-0 group-hover/category-header:opacity-100';

export const OPTION_CATEGORY_NAME_INPUT =
  'min-w-0 flex-1 rounded-sm border border-accent bg-surface px-3 py-2 text-sm text-text';

export const OPTION_CATEGORY_BODY = 'flex flex-col';

export const OPTION_CATEGORY_EMPTY =
  'm-0 px-5 py-3 text-sm italic text-text-secondary';
