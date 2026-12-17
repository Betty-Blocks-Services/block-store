import type { ChangeReviewMode } from './mode';

export interface BuildSaveLabelOptions {
  count: number;
  errorCount: number;
  mode: ChangeReviewMode;
  warningCount: number;
}

export const buildSaveLabel = ({
  count,
  errorCount,
  mode,
  warningCount,
}: BuildSaveLabelOptions): string => {
  if (mode === 'ai-proposal') {
    return `Apply ${count} change${count === 1 ? '' : 's'}`;
  }
  if (errorCount > 0) {
    return `${errorCount} error${errorCount === 1 ? '' : 's'} · Save anyway`;
  }
  if (warningCount > 0) {
    return `${warningCount} warning${warningCount === 1 ? '' : 's'} · Save changes`;
  }
  return `${count} · Save changes`;
};
