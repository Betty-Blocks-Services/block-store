import type { ButtonHTMLAttributes, ReactElement } from 'react';

export type ButtonSize = 'medium' | 'small';

export type ButtonVariant = 'brand' | 'default' | 'primary';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  size?: ButtonSize;
  variant?: ButtonVariant;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  brand:
    'border border-transparent bg-brand-bg text-brand-text hover:opacity-90 disabled:opacity-50',
  default:
    'border border-border bg-transparent text-text hover:bg-surface-alt disabled:opacity-50',
  primary:
    'border border-transparent bg-accent text-accent-contrast hover:opacity-90 disabled:opacity-50',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  medium: 'px-6 py-3 text-base',
  small: 'px-4 py-2 text-sm',
};

export const Button = ({
  className = '',
  size = 'medium',
  type = 'button',
  variant = 'default',
  ...rest
}: ButtonProps): ReactElement => (
  <button
    className={`inline-flex items-center justify-center gap-2 rounded-sm font-semibold transition-colors disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
    type={type}
    {...rest}
  />
);
