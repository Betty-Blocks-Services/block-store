export const SECTION_HEAD =
  'mb-[0.6rem] flex items-center gap-4 [&_h3]:m-0 [&_h3]:text-lg';

export const SECTION_COUNT =
  'rounded-full border border-border bg-surface-sunken px-3 py-1 font-mono text-xs leading-none font-semibold text-text-secondary';

export const SECTION_HEAD_SPACER = 'flex-1';

export const SECTION_EMPTY =
  'flex flex-col items-center gap-2 rounded-md border border-dashed border-border bg-surface-alt px-6 py-7 text-center';

export const SECTION_EMPTY_TITLE =
  'mt-[0.3rem] mb-0 text-base font-semibold text-text';

export const SECTION_EMPTY_SUB =
  'mt-0 mb-[0.5rem] max-w-[42ch] text-base text-text-secondary';

export const SECTION_EMPTY_CODE =
  'rounded-sm border border-border bg-surface-sunken px-2 py-1 font-mono text-[0.85em]';

export type SectionButtonVariant = 'default' | 'primary';

export type SectionButtonSize = 'medium' | 'small';

const SECTION_BUTTON_COMMON =
  'inline-flex cursor-pointer items-center gap-3 rounded-sm border';

const SECTION_BUTTON_SIZE_CLASSES: Record<SectionButtonSize, string> = {
  medium: 'px-5 py-3 text-base',
  small: 'px-4 py-2 text-sm',
};

const SECTION_BUTTON_VARIANT_CLASSES: Record<SectionButtonVariant, string> = {
  default: 'border-border bg-surface text-text hover:bg-surface-alt',
  primary:
    'border-accent bg-accent font-semibold text-accent-contrast hover:brightness-[0.92]',
};

export const sectionButtonClass = (
  variant: SectionButtonVariant = 'default',
  size: SectionButtonSize = 'medium',
): string =>
  `${SECTION_BUTTON_COMMON} ${SECTION_BUTTON_SIZE_CLASSES[size]} ${SECTION_BUTTON_VARIANT_CLASSES[variant]}`;

export const ICON_BTN =
  'grid h-[26px] w-[26px] flex-none cursor-pointer place-items-center rounded-sm border border-transparent bg-transparent text-base text-text-secondary hover:bg-danger-bg hover:text-danger';
