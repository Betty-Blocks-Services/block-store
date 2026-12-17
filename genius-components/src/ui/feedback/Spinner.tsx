import type { ReactElement } from 'react';

export interface SpinnerProps {
  size?: number;
}

export const Spinner = ({ size = 40 }: SpinnerProps): ReactElement => (
  <span
    aria-label="Loading"
    className="inline-block animate-spin rounded-full border-4 border-surface-alt border-t-accent"
    role="status"
    style={{ height: size, width: size }}
  />
);
