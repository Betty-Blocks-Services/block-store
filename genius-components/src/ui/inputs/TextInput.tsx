import type { InputHTMLAttributes, ReactElement } from 'react';

export type TextInputSize = 'medium' | 'small';

export interface TextInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  size?: TextInputSize;
}

const SIZE_CLASSES: Record<TextInputSize, string> = {
  medium: 'px-5 py-3 text-base',
  small: 'px-4 py-2 text-sm',
};

export const TextInput = ({
  className = '',
  size = 'medium',
  type = 'text',
  ...rest
}: TextInputProps): ReactElement => (
  <input
    className={`w-full rounded-sm border border-border bg-surface-alt text-text outline-none transition-colors placeholder:text-text-secondary hover:border-text-secondary focus:border-accent focus:bg-surface focus:ring-2 focus:ring-accent/15 disabled:cursor-not-allowed disabled:opacity-50 ${SIZE_CLASSES[size]} ${className}`}
    type={type}
    {...rest}
  />
);
