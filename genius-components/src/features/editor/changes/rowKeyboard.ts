import type { KeyboardEvent } from 'react';

export const handleRowKeyDown =
  (onActivate: () => void) =>
  (event: KeyboardEvent): void => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    onActivate();
  };
