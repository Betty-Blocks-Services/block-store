import type { ReactElement } from 'react';

import type { ValidationError } from '@/lib/validation';

export interface ValidationErrorsProps {
  errors: ValidationError[];
  flush?: boolean;
}

export const ValidationErrors = ({
  errors,
  flush = false,
}: ValidationErrorsProps): ReactElement | null => {
  if (errors.length === 0) return null;

  return (
    <ul
      className={`m-0 ${flush ? 'rounded-none' : 'rounded-sm'} bg-danger-bg px-6 py-4 text-base leading-normal text-danger`}
    >
      {errors.map((error) => (
        <li key={`${error.line ?? ''}:${error.column ?? ''}:${error.message}`}>
          {error.line !== undefined ? `Line ${error.line}: ` : ''}
          {error.message}
        </li>
      ))}
    </ul>
  );
};
