import type { InputHTMLAttributes, ReactElement } from 'react';

import { SearchIcon } from '../icons/Icons';
import type { TextInputSize } from './TextInput';

export interface SearchInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'type'> {
  size?: TextInputSize;
}

const SIZE_CLASSES: Record<TextInputSize, string> = {
  medium: 'py-3 pl-10 pr-5 text-base',
  small: 'py-2 pl-9 pr-4 text-sm',
};

const ICON_SIZE_CLASSES: Record<TextInputSize, string> = {
  medium: 'left-3.5 h-4 w-4',
  small: 'left-3 h-3.5 w-3.5',
};

export const SearchInput = ({
  className = '',
  size = 'medium',
  ...rest
}: SearchInputProps): ReactElement => (
  <div className="relative w-full">
    <SearchIcon
      className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-text-secondary ${ICON_SIZE_CLASSES[size]}`}
    />
    <input
      className={`w-full rounded-sm border border-border bg-surface-alt text-text outline-none transition-colors placeholder:text-text-secondary hover:border-text-secondary focus:border-accent focus:bg-surface focus:ring-2 focus:ring-accent/15 disabled:cursor-not-allowed disabled:opacity-50 ${SIZE_CLASSES[size]} ${className}`}
      type="search"
      {...rest}
    />
  </div>
);
