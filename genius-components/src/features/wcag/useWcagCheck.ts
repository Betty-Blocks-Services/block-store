import type { AxeResults } from 'axe-core';
import { useCallback, useEffect, useState, type RefObject } from 'react';

import { runAxe, type AxeRunner } from './runWcagCheck';
import {
  MISSING_TARGET_MESSAGE,
  resolveAxeTarget,
  toErrorMessage,
} from './wcagResultModel';

export interface UseWcagCheckArgs {
  containerRef: RefObject<HTMLElement | null>;
  resetKey: string;
  runner?: AxeRunner;
}

export interface WcagCheckState {
  error: string | null;
  isRunning: boolean;
  results: AxeResults | null;
  run: () => void;
}

export const useWcagCheck = ({
  containerRef,
  resetKey,
  runner = runAxe,
}: UseWcagCheckArgs): WcagCheckState => {
  const [error, setError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState<AxeResults | null>(null);

  useEffect(() => {
    setError(null);
    setResults(null);
  }, [resetKey]);

  const run = useCallback(() => {
    const target = resolveAxeTarget(containerRef.current);

    if (!target) {
      setError(MISSING_TARGET_MESSAGE);
      setResults(null);

      return;
    }

    setError(null);
    setResults(null);
    setIsRunning(true);

    runner(target)
      .then(setResults)
      .catch((caught: unknown) => setError(toErrorMessage(caught)))
      .finally(() => setIsRunning(false));
  }, [containerRef, runner]);

  return { error, isRunning, results, run };
};
