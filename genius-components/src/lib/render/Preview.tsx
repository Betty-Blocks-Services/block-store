import React, { useEffect, useMemo, useState } from 'react';

import type { Widget } from '../../shared/widget';
import { isReactIncompatibleError, useDependencies } from '../dependencies';
import { createExample } from './buildPreviewInput';
import { collectDependencySpecs, selectUsedWidgets } from './selectWidgets';
import { theme } from './theme/constants';
import { getLoadedIcons, loadIcons } from './theme/icons';
import { ThemeVariables } from './ThemeVariables';
import type { RenderMode } from './types';

export { createExample } from './buildPreviewInput';

interface PreviewErrorBoundaryProps {
  children?: React.ReactNode;
  fallback?: React.ReactNode;
}

interface PreviewErrorBoundaryState {
  error: Error | null;
  hasError: boolean;
}

class PreviewErrorBoundary extends React.Component<
  PreviewErrorBoundaryProps,
  PreviewErrorBoundaryState
> {
  constructor(props: PreviewErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(
    error: Error,
  ): Partial<PreviewErrorBoundaryState> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error('Preview Error Boundary caught an error:', error, errorInfo);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      // Render a caller-supplied fallback (the dependency placeholder) instead
      // of the generic error panel when one is given.
      if (this.props.fallback !== undefined) {
        return this.props.fallback;
      }
      return (
        <div
          style={{
            padding: '2rem',
            backgroundColor: '#fff3cd',
            border: '1px solid #ffeaa7',
            borderRadius: '4px',
            color: '#856404',
          }}
        >
          <h3>Preview Error</h3>
          <p>Something went wrong while rendering the preview.</p>
          <details style={{ marginTop: '1rem' }}>
            <summary>Error Details</summary>
            <pre
              style={{
                marginTop: '0.5rem',
                padding: '0.5rem',
                backgroundColor: '#f8f9fa',
                borderRadius: '4px',
                fontSize: '0.875rem',
                overflow: 'auto',
              }}
            >
              {this.state.error?.toString()}
            </pre>
          </details>
        </div>
      );
    }

    return this.props.children;
  }
}

interface DependencyPlaceholderProps {
  error?: Error;
  reactVersion: string;
}

// Default placeholder when a dependency can't run on the selected React
// version. Authors can override it with an `if (isDev)` branch in their widget.
const DependencyPlaceholder = ({
  error,
  reactVersion,
}: DependencyPlaceholderProps): React.ReactElement => (
  <div
    style={{
      margin: '1rem',
      padding: '1.25rem',
      border: '1px dashed #cbd5e1',
      borderRadius: '6px',
      background: '#f8fafc',
      color: '#475569',
      fontSize: '0.875rem',
    }}
  >
    <strong
      style={{ display: 'block', marginBottom: '0.35rem', color: '#334155' }}
    >
      Preview unavailable on React {reactVersion}
    </strong>
    <p style={{ margin: 0 }}>
      This component uses a dependency that needs a newer React than the
      selected version. It will render normally once the app is compiled against
      its runtime React.
    </p>
    {error?.message && (
      <details style={{ marginTop: '0.6rem' }}>
        <summary style={{ cursor: 'pointer' }}>Details</summary>
        <pre
          style={{
            marginTop: '0.4rem',
            whiteSpace: 'pre-wrap',
            fontSize: '0.8rem',
            color: '#64748b',
          }}
        >
          {error.message}
        </pre>
      </details>
    )}
  </div>
);

// React versions to resolve dependencies against. Default is React 17 — the
// version the internal IDE runs, i.e. the production target authors care about.
const REACT_VERSIONS = [
  { label: 'React 17 (production target)', value: '17.0.2' },
  { label: 'React 18', value: '18.3.1' },
  { label: 'React 19 (playground host)', value: '19.1.0' },
];
const REACT_VERSION_STORAGE_KEY = 'we-preview-react-version';
const DEFAULT_REACT_VERSION = REACT_VERSIONS[0].value;

// Stable identities for the "nothing passed" case — an inline `= {}` default
// gets a fresh object every call, which defeats both `React.memo` below and
// every `useMemo` inside this component keyed on these props (they'd see a
// "changed" dependency on every render even when the caller passed nothing).
const EMPTY_TEST_OPTIONS: Record<string, unknown> = {};
const EMPTY_PAGE_VARIABLES: Record<string, unknown> = {};

export interface PreviewProps {
  example: string;
  mode?: RenderMode;
  pageVariables?: Record<string, unknown>;
  testOptions?: Record<string, unknown>;
  widgetName?: string;
  widgets: Widget[];
}

const PreviewComponent = ({
  example,
  mode,
  pageVariables = EMPTY_PAGE_VARIABLES,
  testOptions = EMPTY_TEST_OPTIONS,
  widgetName = '',
  widgets,
}: PreviewProps): React.ReactElement => {
  const [reactVersion, setReactVersion] = useState(() => {
    if (typeof window === 'undefined') return DEFAULT_REACT_VERSION;
    const stored = window.localStorage.getItem(REACT_VERSION_STORAGE_KEY);
    return stored && REACT_VERSIONS.some((v) => v.value === stored)
      ? stored
      : DEFAULT_REACT_VERSION;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(REACT_VERSION_STORAGE_KEY, reactVersion);
  }, [reactVersion]);

  const [iconsReady, setIconsReady] = useState(() => Boolean(getLoadedIcons()));

  useEffect(() => {
    if (iconsReady) return undefined;
    let cancelled = false;
    loadIcons().then(() => {
      if (!cancelled) setIconsReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [iconsReady]);

  const filteredWidgets = useMemo(
    () => selectUsedWidgets(example, widgets),
    [example, widgets],
  );

  const dependencySpecs = useMemo(
    () => collectDependencySpecs(filteredWidgets),
    [filteredWidgets],
  );

  const {
    status: depStatus,
    dependencies,
    resolved: resolvedDeps,
    error: depError,
  } = useDependencies(dependencySpecs, reactVersion);

  const isDev = mode !== 'prod';

  // In design time a React-incompat dependency isn't a hard failure (the
  // compiled app runs a newer React), so we still render the component instead
  // of the red error — see the render path below.
  const incompatibleInDev =
    depStatus === 'error' &&
    isDev &&
    Boolean(depError && isReactIncompatibleError(depError));

  const Example = useMemo(() => {
    if (depStatus !== 'ready' && !incompatibleInDev) return null;
    if (!iconsReady) return null;

    try {
      if (!example || typeof example !== 'string') {
        throw new Error('Invalid example data provided');
      }

      return createExample(
        filteredWidgets,
        example,
        mode,
        testOptions,
        widgetName,
        dependencies,
        incompatibleInDev,
        pageVariables,
      );
    } catch (error) {
      console.error('Create example error:', error);
      return () =>
        React.createElement(
          'div',
          {
            style: {
              padding: '1rem',
              backgroundColor: '#f8d7da',
              border: '1px solid #f5c6cb',
              borderRadius: '4px',
              color: '#721c24',
            },
          },
          'Failed to create example component',
        );
    }
  }, [
    example,
    mode,
    filteredWidgets,
    testOptions,
    widgetName,
    depStatus,
    dependencies,
    iconsReady,
    incompatibleInDev,
    pageVariables,
  ]);

  // Shared across loading/error/ready so the React-version selector stays
  // reachable even mid-resolution or on failure.
  const dependencyBar = dependencySpecs.length > 0 && (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: '0.4rem',
        padding: '0.4rem 0.6rem',
        fontSize: '11px',
        color: '#475569',
        borderBottom: '1px solid #e2e8f0',
        background: '#f8fafc',
      }}
    >
      <label style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
        <span style={{ fontWeight: 600 }}>React:</span>
        <select
          value={reactVersion}
          onChange={(e) => setReactVersion(e.target.value)}
          style={{
            fontSize: '11px',
            padding: '0.1rem 0.3rem',
            border: '1px solid #cbd5e1',
            borderRadius: '4px',
            background: '#fff',
            color: '#1f2937',
          }}
        >
          {REACT_VERSIONS.map((v) => (
            <option key={v.value} value={v.value}>
              {v.label}
            </option>
          ))}
        </select>
      </label>
      {resolvedDeps && resolvedDeps.length > 0 && (
        <>
          <span style={{ fontWeight: 600, marginLeft: '0.4rem' }}>
            Dependencies:
          </span>
          {resolvedDeps.map((dep) => {
            const isLocal = dep.source === 'local';
            return (
              <span
                key={dep.label}
                style={{
                  padding: '0.1rem 0.4rem',
                  borderRadius: '999px',
                  background: isLocal ? '#dcfce7' : '#e0f2fe',
                  color: isLocal ? '#166534' : '#0369a1',
                  fontFamily: 'monospace',
                }}
                title={`Requested ${dep.requested} → resolved ${dep.resolved} (${dep.source ?? 'remote'})`}
              >
                {dep.label}: {dep.resolved}
                {isLocal ? ' ●' : ''}
              </span>
            );
          })}
        </>
      )}
    </div>
  );

  try {
    if (depStatus === 'loading') {
      return (
        <div className="we-preview">
          {dependencyBar}
          <div
            style={{
              padding: '1rem',
              color: '#666',
              fontSize: '0.875rem',
            }}
          >
            Loading external dependencies…
          </div>
        </div>
      );
    }

    // Genuine failures (and any failure in prod mode) stay hard errors; the
    // design-time React-incompat case falls through to render below.
    if (depStatus === 'error' && !incompatibleInDev) {
      return (
        <div className="we-preview">
          {dependencyBar}
          <div
            style={{
              padding: '1rem',
              backgroundColor: '#f8d7da',
              border: '1px solid #f5c6cb',
              borderRadius: '4px',
              color: '#721c24',
            }}
          >
            <strong>Failed to load dependency.</strong>
            <pre
              style={{
                marginTop: '0.5rem',
                fontSize: '0.875rem',
                whiteSpace: 'pre-wrap',
              }}
            >
              {depError?.message ?? String(depError)}
            </pre>
          </div>
        </div>
      );
    }

    return (
      <ThemeVariables theme={theme}>
        <div className="we-preview">
          {dependencyBar}
          {/* key remounts the boundary on version/mode change so a stale
              caught error doesn't persist. */}
          <PreviewErrorBoundary
            key={`${reactVersion}:${mode}:${depStatus}`}
            fallback={
              incompatibleInDev ? (
                <DependencyPlaceholder
                  reactVersion={reactVersion}
                  error={depError}
                />
              ) : undefined
            }
          >
            {Example ? <Example /> : null}
          </PreviewErrorBoundary>
        </div>
      </ThemeVariables>
    );
  } catch (error) {
    console.error('Preview component error:', error);
    return (
      <div className="we-preview">
        <div
          style={{
            padding: '2rem',
            backgroundColor: '#f8d7da',
            border: '1px solid #f5c6cb',
            borderRadius: '4px',
            color: '#721c24',
          }}
        >
          <h3>Preview Failed to Load</h3>
          <p>Unable to render the preview due to an error.</p>
          <details style={{ marginTop: '1rem' }}>
            <summary>Error Details</summary>
            <pre
              style={{
                marginTop: '0.5rem',
                padding: '0.5rem',
                backgroundColor: '#f8f9fa',
                borderRadius: '4px',
                fontSize: '0.875rem',
                overflow: 'auto',
              }}
            >
              {error instanceof Error ? error.toString() : String(error)}
            </pre>
          </details>
        </div>
      </div>
    );
  }
};

// Memoized so a parent rerender that doesn't actually change any of these
// props (e.g. the playground panel updating unrelated local state) skips
// this component entirely, instead of reaching the `useMemo`s above and
// re-running the Babel transpile for widget code that hasn't changed.
export const Preview = React.memo(PreviewComponent);
