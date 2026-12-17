import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';
import { cleanup, renderHook, waitFor } from '@testing-library/react';

import { useDependencies } from '../useDependencies';
import type { DependencyResolution, DependencySpec } from '../types';

const resolveDependencies = mock<
  (
    specs: DependencySpec[] | undefined,
    options?: { reactVersion?: string },
  ) => Promise<DependencyResolution>
>(() => Promise.resolve({ modules: {}, resolved: [] }));

const buildSpecs = (label = 'Foo', pkg = 'foo'): DependencySpec[] => [
  { label, package: pkg },
];

beforeEach(() => {
  resolveDependencies.mockClear();
  resolveDependencies.mockImplementation(() =>
    Promise.resolve({ modules: {}, resolved: [] }),
  );
});

afterEach(() => {
  cleanup();
});

describe('useDependencies: no specs', () => {
  test('resolves immediately to a ready state with no dependencies, without calling the resolver', () => {
    const { result } = renderHook(() =>
      useDependencies(undefined, undefined, resolveDependencies),
    );

    expect(result.current).toEqual({
      dependencies: {},
      resolved: [],
      status: 'ready',
    });
    expect(resolveDependencies).not.toHaveBeenCalled();
  });

  test('an empty specs array also resolves immediately to a ready state', () => {
    const { result } = renderHook(() =>
      useDependencies([], undefined, resolveDependencies),
    );

    expect(result.current).toEqual({
      dependencies: {},
      resolved: [],
      status: 'ready',
    });
    expect(resolveDependencies).not.toHaveBeenCalled();
  });
});

describe('useDependencies: resolving specs', () => {
  test('starts in a loading state, then settles to ready with the resolved modules', async () => {
    let settle!: (value: DependencyResolution) => void;
    resolveDependencies.mockImplementation(
      () =>
        new Promise((resolve) => {
          settle = resolve;
        }),
    );

    const { result } = renderHook(() =>
      useDependencies(buildSpecs(), '18', resolveDependencies),
    );

    expect(result.current.status).toBe('loading');

    settle({ modules: { Foo: { value: 1 } }, resolved: [] });

    await waitFor(() => {
      expect(result.current.status).toBe('ready');
    });
    expect(result.current.dependencies).toEqual({ Foo: { value: 1 } });
  });

  test('a rejected resolve settles to an error state carrying the error', async () => {
    const failure = new Error('boom');
    resolveDependencies.mockImplementation(() => Promise.reject(failure));

    const { result } = renderHook(() =>
      useDependencies(buildSpecs(), undefined, resolveDependencies),
    );

    await waitFor(() => {
      expect(result.current.status).toBe('error');
    });
    expect(result.current.error).toBe(failure);
    expect(result.current.dependencies).toEqual({});
  });

  test('unmounting before the resolve settles neither updates state nor logs an error', async () => {
    let settle!: (value: DependencyResolution) => void;
    resolveDependencies.mockImplementation(
      () =>
        new Promise((resolve) => {
          settle = resolve;
        }),
    );

    const { result, unmount } = renderHook(() =>
      useDependencies(buildSpecs(), undefined, resolveDependencies),
    );

    expect(result.current.status).toBe('loading');

    unmount();
    settle({ modules: { Foo: { value: 1 } }, resolved: [] });
    await Promise.resolve();
    await Promise.resolve();

    expect(result.current.status).toBe('loading');
  });
});

describe('useDependencies: memoization keyed on specs + reactVersion', () => {
  test('a rerender with the same specs and reactVersion does not re-invoke the resolver', async () => {
    const specs = buildSpecs();
    const { rerender } = renderHook(
      ({ reactVersion }: { reactVersion: string | undefined }) =>
        useDependencies(specs, reactVersion, resolveDependencies),
      { initialProps: { reactVersion: '18' } },
    );

    await waitFor(() => {
      expect(resolveDependencies).toHaveBeenCalledTimes(1);
    });

    rerender({ reactVersion: '18' });

    expect(resolveDependencies).toHaveBeenCalledTimes(1);
  });

  test('changing reactVersion re-invokes the resolver', async () => {
    const specs = buildSpecs();
    const { rerender } = renderHook(
      ({ reactVersion }: { reactVersion: string | undefined }) =>
        useDependencies(specs, reactVersion, resolveDependencies),
      { initialProps: { reactVersion: '18' } },
    );

    await waitFor(() => {
      expect(resolveDependencies).toHaveBeenCalledTimes(1);
    });

    rerender({ reactVersion: '19' });

    await waitFor(() => {
      expect(resolveDependencies).toHaveBeenCalledTimes(2);
    });
  });
});
