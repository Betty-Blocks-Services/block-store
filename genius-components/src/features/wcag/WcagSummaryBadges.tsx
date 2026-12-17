import type { ReactElement } from 'react';

import type { WcagSummarySegment, WcagTone } from './wcagResultModel';

const TONE_CLASSES: Record<WcagTone, string> = {
  danger: 'bg-danger-bg text-danger',
  success: 'bg-success-bg text-success',
  warning: 'bg-warning-bg text-warning',
};

export interface WcagSummaryBadgesProps {
  segments: WcagSummarySegment[];
}

export const WcagSummaryBadges = ({
  segments,
}: WcagSummaryBadgesProps): ReactElement => (
  <span className="flex flex-wrap items-center gap-3">
    {segments.map((segment) => (
      <span
        className={`rounded-full px-4 py-1 text-xs font-semibold ${TONE_CLASSES[segment.tone]}`}
        key={segment.key}
      >
        {segment.label}
      </span>
    ))}
  </span>
);
