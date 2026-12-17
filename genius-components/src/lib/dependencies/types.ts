export interface DependencySpecV1 {
  imports?: string[];
  label: string;
  package: string;
}

export type DependencyImportBinding =
  | 'default'
  | '*'
  | string[]
  | { default?: string; named?: Record<string, string> | string[] };

export interface DependencyImportV2 {
  as: string;
  import?: DependencyImportBinding;
  subpath?: string;
}

export interface DependencySpecV2 {
  imports?: DependencyImportV2[];
  package: string;
  stylesheets?: string[];
}

export type DependencySpec = DependencySpecV1 | DependencySpecV2;

export interface ResolvedDependencyInfo {
  label: string;
  requested: string;
  resolved: string;
  source?: 'local' | 'remote';
}

export interface DependencyResolution {
  modules: Record<string, unknown>;
  resolved: ResolvedDependencyInfo[];
}

export type DependencyStatus = 'loading' | 'ready' | 'error';

export type DependencyLoadStatus = 'loading' | 'loaded' | 'failed';

export interface DependencyLoadEvent {
  message?: string;
  packageSpec: string;
  status: DependencyLoadStatus;
}

export type DependencyStatusListener = (event: DependencyLoadEvent) => void;

export interface ReactIncompatibleError extends Error {
  code: 'REACT_INCOMPATIBLE';
}

export interface DependenciesState {
  dependencies: Record<string, unknown>;
  error?: Error;
  resolved: ResolvedDependencyInfo[];
  status: DependencyStatus;
}
