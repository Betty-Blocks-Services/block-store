import {
  Fragment,
  useEffect,
  useMemo,
  useState,
  type ReactElement,
} from 'react';
import { Link } from 'react-router';

import {
  sortWidgetsForReport,
  sweepEntry,
  sweepTotalsLabel,
  toRuleRows,
  useWcagSweep,
  WcagRuleList,
  WcagSummaryBadges,
  type WidgetChecker,
} from '@/features/wcag';
import { useWidgetStore } from '@/stores/widgetStore';
import { Button } from '@/ui';
import { formatReportDate, toReportRow } from './wcagReportRowModel';

const CELL_CLASSNAME = 'px-6 py-4 align-top text-sm';

const HEAD_CELL_CLASSNAME =
  'px-6 py-4 text-left text-sm font-semibold text-text-secondary';

export interface WcagReportPageProps {
  check?: WidgetChecker;
  now?: () => Date;
}

export const WcagReportPage = ({
  check,
  now = () => new Date(),
}: WcagReportPageProps): ReactElement => {
  const widgets = useWidgetStore((state) => state.widgets);
  const load = useWidgetStore((state) => state.load);

  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    void load();
  }, [load]);

  const { checkable, isRunning, progress, resolved, run, state, totals } =
    useWcagSweep({ check, widgets });

  const sorted = useMemo(() => sortWidgetsForReport(widgets), [widgets]);
  const generatedOn = useMemo(() => formatReportDate(now()), [now]);

  return (
    <div className="min-h-screen bg-surface-sunken [-webkit-print-color-adjust:exact] [print-color-adjust:exact]">
      <div className="hidden px-8 pt-8 print:block">
        <h1 className="m-0 text-xl font-semibold text-text">
          WCAG Compliance Report
        </h1>
        <p className="m-0 mt-2 text-sm text-text-secondary">
          Generated {generatedOn}
          {totals.checked > 0 && ` · ${sweepTotalsLabel(totals)}`}
        </p>
      </div>

      <header className="sticky top-0 z-10 border-b border-chrome-line bg-chrome px-7 print:hidden">
        <div className="flex h-16 items-center justify-between gap-5">
          <div className="flex min-w-0 items-center gap-5">
            <Link
              className="text-sm text-on-chrome-secondary no-underline hover:text-on-chrome"
              to="/component-editor"
            >
              ← Editor
            </Link>
            <h1 className="m-0 text-lg font-semibold text-on-chrome">
              WCAG Compliance Report
            </h1>
            {totals.checked > 0 && (
              <span className="truncate text-sm text-on-chrome-secondary">
                {sweepTotalsLabel(totals)}
              </span>
            )}
          </div>
          <div className="flex flex-none items-center gap-4">
            {totals.checked > 0 && (
              <Button
                onClick={() => window.print()}
                size="small"
                variant="brand"
              >
                Print / Export PDF
              </Button>
            )}
            <Button
              disabled={isRunning || widgets.length === 0}
              onClick={run}
              size="small"
              variant="primary"
            >
              {isRunning
                ? `Checking ${resolved} / ${widgets.length}…`
                : `Run all checks (${checkable})`}
            </Button>
          </div>
        </div>
        {isRunning && (
          <div className="-mx-7 h-[3px] bg-chrome-line">
            <div
              className="h-full bg-accent transition-[width] duration-150 ease-[ease]"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}
      </header>

      <div className="mx-auto max-w-[1200px] p-7 print:max-w-full print:p-0">
        <div className="overflow-hidden rounded-md border border-border bg-surface shadow-raised print:rounded-none print:border-0 print:shadow-none">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-border bg-surface-alt">
                <th className={`${HEAD_CELL_CLASSNAME} w-[35%]`}>Component</th>
                <th className={`${HEAD_CELL_CLASSNAME} w-[25%]`}>Category</th>
                <th className={`${HEAD_CELL_CLASSNAME} w-[10%]`}>Type</th>
                <th className={`${HEAD_CELL_CLASSNAME} w-[30%]`}>
                  WCAG status
                </th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((widget) => {
                const entry = sweepEntry(state, widget.name);
                const view = toReportRow(widget, entry);
                const isExpanded = expanded === widget.name;

                return (
                  <Fragment key={widget.name}>
                    <tr className="border-t border-border [break-inside:avoid]">
                      <td className={CELL_CLASSNAME}>
                        {view.canExpand ? (
                          <button
                            aria-expanded={isExpanded}
                            className="flex cursor-pointer items-center gap-4 border-0 bg-transparent p-0 text-left text-sm font-semibold text-text"
                            onClick={() =>
                              setExpanded(isExpanded ? null : widget.name)
                            }
                            type="button"
                          >
                            <span
                              aria-hidden
                              className="text-xs text-text-secondary print:hidden"
                            >
                              {isExpanded ? '▾' : '▸'}
                            </span>
                            {view.name}
                          </button>
                        ) : (
                          <span className="font-semibold text-text">
                            {view.name}
                          </span>
                        )}
                      </td>
                      <td className={`${CELL_CLASSNAME} text-text-secondary`}>
                        {view.category}
                      </td>
                      <td className={`${CELL_CLASSNAME} text-text-secondary`}>
                        {view.type}
                      </td>
                      <td className={CELL_CLASSNAME}>
                        {view.statusLabel ? (
                          <span
                            className="text-text-secondary"
                            title={view.statusTitle}
                          >
                            {view.statusLabel}
                          </span>
                        ) : (
                          <WcagSummaryBadges segments={view.segments} />
                        )}
                      </td>
                    </tr>
                    {entry.results && (
                      <tr
                        className={`bg-surface-alt [break-inside:avoid] print:table-row ${isExpanded ? '' : 'hidden'}`}
                      >
                        <td className="px-6 pb-5" colSpan={4}>
                          <WcagRuleList rows={toRuleRows(entry.results)} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
