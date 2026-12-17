import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { Widget } from '@/shared';
import {
  checkWidgetOffscreen,
  type WidgetChecker,
} from './checkWidgetOffscreen';
import {
  countCheckable,
  doneEntry,
  errorEntry,
  isCheckable,
  resolvedCount,
  RUNNING_ENTRY,
  SKIPPED_ENTRY,
  sweepProgress,
  sweepTotals,
  withEntry,
  type SweepState,
  type SweepTotals,
} from './wcagSweepModel';

export interface UseWcagSweepArgs {
  check?: WidgetChecker;
  widgets: Widget[];
}

export interface WcagSweepState {
  checkable: number;
  isRunning: boolean;
  progress: number;
  resolved: number;
  run: () => void;
  state: SweepState;
  totals: SweepTotals;
}

export const useWcagSweep = ({
  check = checkWidgetOffscreen,
  widgets,
}: UseWcagSweepArgs): WcagSweepState => {
  const [state, setState] = useState<SweepState>({});
  const [isRunning, setIsRunning] = useState(false);

  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const run = useCallback(() => {
    setState({});
    setIsRunning(true);

    const apply = (name: string, entry: SweepState[string]): void => {
      if (!isMountedRef.current) return;

      setState((previous) => withEntry(previous, name, entry));
    };

    const sweep = async (): Promise<void> => {
      for (const widget of widgets) {
        if (!isMountedRef.current) return;

        if (!isCheckable(widget)) {
          apply(widget.name, SKIPPED_ENTRY);
          continue;
        }

        apply(widget.name, RUNNING_ENTRY);

        try {
          apply(widget.name, doneEntry(await check(widget, widgets)));
        } catch (error) {
          apply(widget.name, errorEntry(error));
        }
      }
    };

    void sweep().finally(() => {
      if (isMountedRef.current) setIsRunning(false);
    });
  }, [check, widgets]);

  const totals = useMemo(() => sweepTotals(state), [state]);
  const resolved = useMemo(() => resolvedCount(state), [state]);
  const checkable = useMemo(() => countCheckable(widgets), [widgets]);

  return {
    checkable,
    isRunning,
    progress: sweepProgress(resolved, widgets.length),
    resolved,
    run,
    state,
    totals,
  };
};
