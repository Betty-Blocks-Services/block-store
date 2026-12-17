import type { ButtonHTMLAttributes, ReactElement } from 'react';

export type IconButtonSize = 'medium' | 'small';

export type IconButtonTone = 'chrome' | 'default';

export type IconButtonVariant = 'ghost' | 'outline';

export interface IconButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  'aria-label': string;
  size?: IconButtonSize;
  tone?: IconButtonTone;
  variant?: IconButtonVariant;
}

const SIZE_CLASSES: Record<IconButtonSize, string> = {
  medium: 'h-9 w-9',
  small: 'h-8 w-8',
};

const VARIANT_CLASSES: Record<IconButtonVariant, string> = {
  ghost: 'rounded-sm border-0 bg-transparent',
  outline: 'rounded-full border border-border bg-transparent',
};

const TONE_CLASSES: Record<IconButtonTone, string> = {
  chrome: 'text-on-chrome-secondary hover:bg-chrome-hover hover:text-on-chrome',
  default: 'text-text-secondary hover:bg-surface-alt hover:text-text',
};

export const IconButton = ({
  className = '',
  size = 'medium',
  tone = 'default',
  type = 'button',
  variant = 'ghost',
  ...rest
}: IconButtonProps): ReactElement => (
  <button
    className={`inline-flex items-center justify-center transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${TONE_CLASSES[tone]} ${className}`}
    type={type}
    {...rest}
  />
);
