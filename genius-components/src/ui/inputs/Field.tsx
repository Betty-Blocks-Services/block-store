import type { ReactElement, ReactNode } from 'react';

export interface FieldProps {
  children: ReactNode;
  error?: string;
  hint?: string;
  htmlFor?: string;
  label: string;
}

export const Field = ({
  children,
  error,
  hint,
  htmlFor,
  label,
}: FieldProps): ReactElement => {
  const helperText = error ?? hint;
  const helperClassName = error ? 'text-danger' : 'text-text-secondary';

  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-medium text-text" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {helperText && (
        <p className={`text-xs ${helperClassName}`}>{helperText}</p>
      )}
    </div>
  );
};
