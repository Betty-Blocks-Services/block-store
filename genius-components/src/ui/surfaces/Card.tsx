import type { HTMLAttributes, ReactElement } from 'react';

export type CardPadding = 'compact' | 'default' | 'none';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padding?: CardPadding;
}

const PADDING_CLASSES: Record<CardPadding, string> = {
  compact: 'p-4',
  default: 'p-6',
  none: '',
};

export const Card = ({
  className = '',
  padding = 'default',
  ...rest
}: CardProps): ReactElement => (
  <div
    className={`rounded-md border border-border bg-surface shadow-raised ${PADDING_CLASSES[padding]} ${className}`}
    {...rest}
  />
);
