export const PKG_PANEL = 'flex flex-col gap-4';

export const PKG_LIST =
  'flex flex-col overflow-hidden rounded-md border border-border bg-surface';

export const PKG_ROW =
  'grid grid-cols-[20px_minmax(0,1fr)_auto_24px] items-center gap-4 px-5 py-4';

export const PKG_CARET =
  'cursor-pointer border-0 bg-transparent p-0 text-center text-xs text-text-secondary';

export const PKG_ID = 'flex min-w-0 flex-col gap-1';

export const PKG_SPEC = 'flex min-w-0 items-baseline gap-2 text-base';

export const PKG_NAME = 'font-semibold text-text';

export const PKG_VERSION = 'text-text-secondary';

export const PKG_LABEL_HINT = 'text-xs text-text-secondary';

export const PKG_ERROR = 'flex items-baseline gap-2 text-sm text-danger';

export const PKG_ERROR_ICON = 'flex-none text-xs';

type LoadStatus = 'failed' | 'loaded' | 'loading';

const STATUS_BADGE_CLASSES: Record<LoadStatus, string> = {
  failed:
    'text-danger bg-danger-bg border-[color-mix(in_srgb,var(--color-danger)_30%,transparent)]',
  loaded: 'text-text-secondary',
  loading: 'text-text-secondary',
};

export const statusBadgeClass = (status: LoadStatus): string =>
  `inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-transparent px-4 py-1 text-sm ${STATUS_BADGE_CLASSES[status]}`;

export const PKG_STATUS_DOT =
  'h-[6px] w-[6px] flex-none rounded-full bg-[color-mix(in_srgb,var(--color-text-secondary)_80%,transparent)]';

export const PKG_STATUS_DOT_FAILED =
  'h-[6px] w-[6px] flex-none rounded-full bg-danger';

export const PKG_SPINNER =
  'h-[10px] w-[10px] flex-none animate-spin rounded-full border-[1.5px] border-border border-t-accent motion-reduce:animate-none motion-reduce:border-t-border';

export const PKG_DETAIL =
  'col-span-full mt-[0.5rem] flex flex-col gap-5 rounded-sm border border-border bg-surface-alt p-5';

export const PKG_DETAIL_HEAD = 'flex items-center justify-between gap-4';

export const PKG_DETAIL_TITLE =
  'text-xs font-[650] tracking-[0.05em] text-text-secondary uppercase';

export const PKG_DETAIL_HINT = 'text-sm text-text-secondary';

export const PKG_FIELD = 'flex flex-col gap-2';

export const PKG_FIELD_LABEL = 'text-sm font-semibold text-text-secondary';

export const PKG_FIELD_HINT = 'font-normal';

export const PKG_IMPORT_LIST = 'flex max-w-[480px] flex-col gap-3';

export const PKG_IMPORT_ROW =
  'grid grid-cols-[minmax(0,1fr)_140px_24px] items-center gap-3';

export const PKG_IMPORT_ROW_HEAD = 'text-xs font-semibold text-text-secondary';

const PKG_INPUT_BASE =
  'w-full min-w-0 rounded-sm border bg-surface px-4 py-3 text-base text-text';

export const pkgImportInputClass = (isInvalid = false): string =>
  `${PKG_INPUT_BASE} ${isInvalid ? 'border-danger' : 'border-border'}`;

export const PKG_ADD_ROW =
  'grid grid-cols-[20px_minmax(0,1fr)_110px_auto_24px] items-center gap-4 rounded-md border border-border bg-surface-alt px-5 py-4';

export const PKG_ADD_ROW_INPUT = pkgImportInputClass(false);
