import type { ReactElement } from 'react';

export type StatusDotSeverity = 'error' | 'warning' | 'changed';

export interface StatusDotProps {
  severity: StatusDotSeverity;
}

const LABELS: Record<StatusDotSeverity, string> = {
  changed: 'Unsaved changes',
  error: 'Has errors',
  warning: 'Has warnings',
};

const SEVERITY_CLASSES: Record<StatusDotSeverity, string> = {
  changed: 'bg-accent',
  error: 'bg-danger',
  warning: 'bg-warning-solid',
};

export const StatusDot = ({ severity }: StatusDotProps): ReactElement => (
  <span
    aria-label={LABELS[severity]}
    className={`h-[7px] w-[7px] flex-none rounded-full ${SEVERITY_CLASSES[severity]}`}
    role="img"
    title={LABELS[severity]}
  />
);
