import { useMemo, useState, type ReactElement } from 'react';

import { computeLineDelta } from '@/lib/changes';
import { DiffEditor } from '@/lib/monaco/DiffEditor';
import { SegmentedControl } from '@/ui';

export type DiffLayout = 'unified' | 'split';

const LAYOUT_OPTIONS: { label: string; value: DiffLayout }[] = [
  { label: 'Unified', value: 'unified' },
  { label: 'Side by side', value: 'split' },
];

export interface CodeDiffPaneProps {
  bordered?: boolean;
  isVisible?: boolean;
  language: string;
  layout?: DiffLayout;
  modified: string;
  onLayoutChange?: (layout: DiffLayout) => void;
  original: string;
  revealLine?: number;
  showHeader?: boolean;
  theme?: string;
  title: string;
}

export const CodeDiffPane = ({
  bordered = true,
  isVisible = true,
  language,
  layout: controlledLayout,
  modified,
  onLayoutChange,
  original,
  revealLine,
  showHeader = true,
  theme,
  title,
}: CodeDiffPaneProps): ReactElement => {
  const [uncontrolledLayout, setUncontrolledLayout] =
    useState<DiffLayout>('unified');
  const layout = controlledLayout ?? uncontrolledLayout;
  const setLayout = onLayoutChange ?? setUncontrolledLayout;

  const delta = useMemo(
    () => computeLineDelta(original, modified),
    [modified, original],
  );

  return (
    <div
      className={`flex min-h-0 flex-1 flex-col overflow-hidden ${bordered ? 'rounded-md border border-border' : ''}`}
    >
      {showHeader && (
        <div className="flex flex-wrap items-center gap-5 border-b border-border bg-surface-alt px-5 py-3 text-sm text-text-secondary">
          <span className="font-mono font-bold text-text">{title}</span>
          <span>diff vs last save</span>
          <span className="font-semibold text-success tabular-nums">
            +{delta.added}
          </span>
          <span className="font-semibold text-danger tabular-nums">
            −{delta.removed}
          </span>
          <span className="flex-1" />
          <SegmentedControl
            monospace
            onChange={setLayout}
            options={LAYOUT_OPTIONS}
            size="compact"
            tone="surface"
            value={layout}
          />
        </div>
      )}
      <div className="min-h-0 flex-1">
        <DiffEditor
          height="100%"
          isVisible={isVisible}
          language={language}
          modified={modified}
          original={original}
          renderSideBySide={layout === 'split'}
          revealLine={revealLine}
          theme={theme}
        />
      </div>
    </div>
  );
};
