import { useMemo, useRef, type ComponentType, type ReactElement } from 'react';

import { Preview, type PreviewProps } from '@/lib/render';
import { usePlaygroundStore } from '@/stores/playgroundStore';
import type { Widget } from '@/shared';
import { Button } from '@/ui';
import type { AxeRunner } from './runWcagCheck';
import { useWcagCheck } from './useWcagCheck';
import { summarize, summarySegments, toRuleRows } from './wcagResultModel';
import { WcagRuleList } from './WcagRuleList';
import { WcagSummaryBadges } from './WcagSummaryBadges';

export interface WcagPanelProps {
  isVisible: boolean;
  pageVariableDefaults: Record<string, unknown>;
  PreviewComponent?: ComponentType<PreviewProps>;
  previewDraft: Widget;
  previewWidgets: Widget[];
  runner?: AxeRunner;
}

export const WcagPanel = ({
  isVisible,
  pageVariableDefaults,
  PreviewComponent = Preview,
  previewDraft,
  previewWidgets,
  runner,
}: WcagPanelProps): ReactElement => {
  const containerRef = useRef<HTMLDivElement>(null);

  const envMode = usePlaygroundStore((state) => state.envMode);
  const pageVariableValues = usePlaygroundStore(
    (state) => state.pageVariableValues,
  );
  const testOptions = usePlaygroundStore((state) => state.testOptions);

  const { error, isRunning, results, run } = useWcagCheck({
    containerRef,
    resetKey: previewDraft.name,
    runner,
  });

  const pageVariables = useMemo(
    () => ({ ...pageVariableDefaults, ...pageVariableValues }),
    [pageVariableDefaults, pageVariableValues],
  );

  const rows = results ? toRuleRows(results) : [];
  const segments = results ? summarySegments(summarize(results)) : [];

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-6">
      <div className="flex flex-none items-center justify-between gap-4">
        <h2 className="m-0 text-base font-semibold text-text">WCAG 2.1 AA</h2>
        <Button
          disabled={isRunning}
          onClick={run}
          size="small"
          variant="primary"
        >
          {isRunning ? 'Checking…' : 'Run check'}
        </Button>
      </div>

      <div
        className="relative h-[240px] flex-none overflow-auto rounded-sm border border-border bg-surface [contain:layout_paint]"
        ref={containerRef}
      >
        {isVisible && (
          <PreviewComponent
            example={previewDraft.example ?? ''}
            mode={envMode}
            pageVariables={pageVariables}
            testOptions={testOptions}
            widgetName={previewDraft.name}
            widgets={previewWidgets}
          />
        )}
      </div>

      {error && (
        <p
          className="m-0 rounded-sm bg-danger-bg px-5 py-4 text-sm text-danger"
          role="alert"
        >
          {error}
        </p>
      )}

      {results && !error && (
        <>
          <WcagSummaryBadges segments={segments} />
          <WcagRuleList rows={rows} />
        </>
      )}

      {!results && !error && !isRunning && (
        <p className="m-0 text-sm text-text-secondary">
          Run the check to analyse the rendered component against WCAG 2.1 A and
          AA criteria.
        </p>
      )}
    </div>
  );
};
