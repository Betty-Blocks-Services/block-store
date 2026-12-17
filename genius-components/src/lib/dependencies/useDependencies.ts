import { useEffect, useState } from 'react';

import {
  resolveDependencies,
  type ResolveDependenciesOptions,
} from './dependencyResolver';
import type {
  DependenciesState,
  DependencyResolution,
  DependencySpec,
} from './types';

const READY_EMPTY: DependenciesState = {
  status: 'ready',
  dependencies: {},
  resolved: [],
};

export type ResolveDependenciesFn = (
  specs: DependencySpec[] | undefined,
  options?: ResolveDependenciesOptions,
) => Promise<DependencyResolution>;

export const useDependencies = (
  specs: DependencySpec[] | undefined,
  reactVersion: string | undefined,
  resolve: ResolveDependenciesFn = resolveDependencies,
): DependenciesState => {
  const hasSpecs = Boolean(specs && specs.length);
  const [state, setState] = useState<DependenciesState>(() =>
    hasSpecs
      ? { status: 'loading', dependencies: {}, resolved: [] }
      : READY_EMPTY,
  );

  const key = hasSpecs ? `${reactVersion ?? ''}::${JSON.stringify(specs)}` : '';

  useEffect(() => {
    if (!specs || specs.length === 0) {
      setState(READY_EMPTY);
      return undefined;
    }
    let cancelled = false;
    setState({ status: 'loading', dependencies: {}, resolved: [] });
    resolve(specs, { reactVersion })
      .then(({ modules, resolved }) => {
        if (cancelled) return;
        setState({ status: 'ready', dependencies: modules, resolved });
      })
      .catch((error: Error) => {
        if (cancelled) return;
        setState({
          status: 'error',
          dependencies: {},
          resolved: [],
          error,
        });
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return state;
};
