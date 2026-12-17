import type { Widget } from '@/shared';
import {
  summarize,
  summarySegments,
  type SweepEntry,
  type SweepStatus,
  type WcagSummarySegment,
} from '@/features/wcag';

export interface ReportRowView {
  canExpand: boolean;
  category: string;
  name: string;
  segments: WcagSummarySegment[];
  statusLabel: string | null;
  statusTitle: string | undefined;
  type: string;
}

const STATUS_LABEL: Record<SweepStatus, string | null> = {
  done: null,
  error: 'Error',
  pending: '—',
  running: 'Checking…',
  skipped: 'No example',
};

export const toReportRow = (
  widget: Widget,
  entry: SweepEntry,
): ReportRowView => ({
  canExpand: entry.status === 'done' && entry.results !== null,
  category: widget.category || '—',
  name: widget.displayName ?? widget.name,
  segments: entry.results ? summarySegments(summarize(entry.results)) : [],
  statusLabel: STATUS_LABEL[entry.status],
  statusTitle: entry.error ?? undefined,
  type: widget.type,
});

export const formatReportDate = (date: Date): string =>
  date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
