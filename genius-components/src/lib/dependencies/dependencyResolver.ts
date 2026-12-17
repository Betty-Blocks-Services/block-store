import type {
  DependencyImportBinding,
  DependencyLoadEvent,
  DependencyResolution,
  DependencySpec,
  DependencySpecV1,
  DependencySpecV2,
  DependencyStatusListener,
  ReactIncompatibleError,
  ResolvedDependencyInfo,
} from './types';

const CDN_BASE = 'https://esm.sh';
const LOCAL_MANIFEST_URL = '/runtime-modules/manifest.json';
const moduleCache = new Map<string, Promise<LoadedModule>>();

export const REACT_INCOMPATIBLE = 'REACT_INCOMPATIBLE';

const isReactIncompatibleError = (
  error: unknown,
): error is ReactIncompatibleError =>
  error instanceof Error &&
  (error as { code?: unknown }).code === REACT_INCOMPATIBLE;

const reactIncompatibleError = (message: string): ReactIncompatibleError => {
  const error = new Error(message);
  const props: { code: typeof REACT_INCOMPATIBLE } = {
    code: REACT_INCOMPATIBLE,
  };
  return Object.assign(error, props);
};

interface RuntimeManifest {
  [pkg: string]: { url: string } | undefined;
}

let manifestPromise: Promise<RuntimeManifest> | null = null;
const getManifest = (): Promise<RuntimeManifest> => {
  if (!manifestPromise) {
    manifestPromise = fetch(LOCAL_MANIFEST_URL)
      .then((res) => (res.ok ? res.json() : {}))
      .catch(() => ({}));
  }
  return manifestPromise;
};

const buildRemoteUrl = (pkg: string, subpath?: string): string =>
  subpath
    ? `${CDN_BASE}/${pkg}/${subpath}?external=react,react-dom`
    : `${CDN_BASE}/${pkg}?external=react,react-dom`;

interface ResolvedModuleUrl {
  source: 'local' | 'remote';
  url: string;
}

const resolveModuleUrl = async (
  pkg: string,
  subpath?: string,
): Promise<ResolvedModuleUrl> => {
  if (!subpath) {
    const manifest = await getManifest();
    const local = manifest[pkg];
    if (local?.url) return { url: local.url, source: 'local' };
  }
  return { url: buildRemoteUrl(pkg, subpath), source: 'remote' };
};

const verifyResolvedVersion = async (
  pkg: string,
  url: string,
): Promise<{ esmPath: string | null; resolved: string }> => {
  try {
    const head = await fetch(url, { method: 'HEAD' });
    if (!head.ok) {
      throw new Error(`esm.sh returned ${head.status} for ${pkg}`);
    }
    const esmPath = head.headers.get('x-esm-path') ?? '';
    const resolved = esmPath.match(/^\/((?:@[^/]+\/)?[^/@]+@[^/]+)/)?.[1];
    if (resolved && resolved !== pkg) {
      throw new Error(
        `Requested ${pkg} but esm.sh resolved to ${resolved}. ` +
          `Check the package name and version.`,
      );
    }
    return { resolved: resolved ?? pkg, esmPath: esmPath || null };
  } catch (error) {
    if (error instanceof TypeError) {
      return { resolved: pkg, esmPath: null };
    }
    throw error;
  }
};

interface PackageMeta {
  peerDependencies?: Record<string, string>;
}

const metaCache = new Map<string, Promise<PackageMeta | null>>();
const getPackageMeta = (pkg: string): Promise<PackageMeta | null> => {
  if (!metaCache.has(pkg)) {
    metaCache.set(
      pkg,
      fetch(`${CDN_BASE}/${pkg}/package.json`)
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    );
  }
  const cached = metaCache.get(pkg);
  return cached ?? Promise.resolve(null);
};

const satisfiesReactRange = (version: string, range?: string): boolean => {
  if (!range) return true;
  const major = parseInt(String(version).split('.')[0], 10);
  if (Number.isNaN(major)) return true;
  const alts = range
    .split('||')
    .map((s) => s.trim())
    .filter(Boolean);
  return alts.some((alt) => {
    const m = alt.match(/^([\^~>=<]*)\s*(\d+)/);
    if (!m) return false;
    const op = m[1] ?? '';
    const target = parseInt(m[2], 10);
    if (Number.isNaN(target)) return false;
    if (op === '' || op === '=' || op === '^' || op === '~') {
      return major === target;
    }
    if (op === '>=') return major >= target;
    if (op === '>') return major > target;
    if (op === '<=') return major <= target;
    if (op === '<') return major < target;
    return false;
  });
};

const checkReactCompat = async (
  pkg: string,
  reactVersion?: string,
): Promise<void> => {
  if (!reactVersion) return;
  const meta = await getPackageMeta(pkg);
  if (!meta) return;
  const peerRange = meta.peerDependencies?.react;
  if (!peerRange) return;
  if (!satisfiesReactRange(reactVersion, peerRange)) {
    throw reactIncompatibleError(
      `${pkg} declares peerDependencies.react = "${peerRange}", which does ` +
        `not include React ${reactVersion}. This dependency would not work ` +
        `in the production React ${reactVersion} environment.`,
    );
  }
};

const REACT_API_INTRODUCED_IN: Record<string, number> = {
  useId: 18,
  useSyncExternalStore: 18,
  useDeferredValue: 18,
  useTransition: 18,
  useInsertionEffect: 18,
  use: 19,
  useActionState: 19,
  useFormStatus: 19,
  useOptimistic: 19,
  useFormState: 19,
};

const extractReactImports = (bundleText: string): Set<string> => {
  const imports = new Set<string>();

  const namedFromReact = /import[^"';]*from\s*["']react["']/g;
  for (const m of bundleText.matchAll(namedFromReact)) {
    for (const bracket of m[0].matchAll(/\{([^}]*)\}/g)) {
      for (const tok of bracket[1].split(',')) {
        const name = tok
          .trim()
          .split(/\s+as\s+/)[0]
          .trim();
        if (name && /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(name)) {
          imports.add(name);
        }
      }
    }
  }

  const nsFromReact =
    /import\s*\*\s*as\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*from\s*["']react["']/g;
  for (const m of bundleText.matchAll(nsFromReact)) {
    const alias = m[1];
    const memberAccess = new RegExp(
      `\\b${alias}\\.([A-Za-z_$][A-Za-z0-9_$]*)`,
      'g',
    );
    for (const um of bundleText.matchAll(memberAccess)) {
      imports.add(um[1]);
    }
  }

  return imports;
};

const bundleImportsCache = new Map<string, Promise<Set<string>>>();
const getBundleReactImports = (url: string): Promise<Set<string>> => {
  if (!bundleImportsCache.has(url)) {
    bundleImportsCache.set(
      url,
      (async () => {
        try {
          const r = await fetch(url);
          if (!r.ok) return new Set<string>();
          const text = await r.text();
          return extractReactImports(text);
        } catch {
          return new Set<string>();
        }
      })(),
    );
  }
  const cached = bundleImportsCache.get(url);
  return cached ?? Promise.resolve(new Set<string>());
};

const checkBundleReactCompat = async (
  pkg: string,
  url: string,
  reactVersion?: string,
): Promise<void> => {
  if (!reactVersion) return;
  const targetMajor = parseInt(String(reactVersion).split('.')[0], 10);
  if (Number.isNaN(targetMajor)) return;
  const imports = await getBundleReactImports(url);
  const violations: { minMajor: number; name: string }[] = [];
  for (const name of imports) {
    const minMajor = REACT_API_INTRODUCED_IN[name];
    if (minMajor !== undefined && targetMajor < minMajor) {
      violations.push({ name, minMajor });
    }
  }
  if (violations.length === 0) return;
  const list = violations
    .map((v) => `${v.name} (added in React ${v.minMajor})`)
    .join(', ');
  throw reactIncompatibleError(
    `${pkg} imports React APIs not available in React ${reactVersion}: ${list}. ` +
      `The package's peerDependencies.react may claim broader compatibility, ` +
      `but the bundle actually uses newer APIs and would throw at runtime in ` +
      `React ${reactVersion}.`,
  );
};

const statusListeners = new Set<DependencyStatusListener>();

export const onDependencyStatusChange = (
  listener: DependencyStatusListener,
): (() => void) => {
  statusListeners.add(listener);
  return () => statusListeners.delete(listener);
};

const reportDependencyStatus = (event: DependencyLoadEvent): void => {
  statusListeners.forEach((listener) => listener(event));
};

const describeLoadFailure = (pkg: string, error: unknown): string => {
  const detail = error instanceof Error ? error.message : String(error);
  return `Failed to load ${pkg} — ${detail}`;
};

interface LoadedModule {
  module: Record<string, unknown>;
  resolved: string;
  source: 'local' | 'remote';
}

const loadModule = async (
  pkg: string,
  subpath: string | undefined,
  reactVersion: string | undefined,
): Promise<LoadedModule> => {
  reportDependencyStatus({ packageSpec: pkg, status: 'loading' });

  try {
    await checkReactCompat(pkg, reactVersion);
    const { url: topUrl, source } = await resolveModuleUrl(pkg, subpath);

    let bundleUrl = topUrl;
    let resolvedName = pkg;
    if (source === 'remote') {
      const { resolved, esmPath } = await verifyResolvedVersion(pkg, topUrl);
      resolvedName = resolved;
      if (esmPath) bundleUrl = CDN_BASE + esmPath;
      await checkBundleReactCompat(pkg, bundleUrl, reactVersion);
    }

    const cached =
      moduleCache.get(bundleUrl) ??
      (() => {
        const promise = (async () => {
          const module = await import(/* @vite-ignore */ topUrl);
          return { module, resolved: resolvedName, source };
        })().catch((error: unknown) => {
          moduleCache.delete(bundleUrl);
          throw error;
        });
        moduleCache.set(bundleUrl, promise);
        return promise;
      })();
    const loaded = await cached;
    reportDependencyStatus({ packageSpec: pkg, status: 'loaded' });
    return loaded;
  } catch (error) {
    if (isReactIncompatibleError(error)) throw error;

    reportDependencyStatus({
      message: describeLoadFailure(pkg, error),
      packageSpec: pkg,
      status: 'failed',
    });
    throw error;
  }
};

const injectedStylesheets = new Set<string>();
const injectStylesheet = (pkg: string, relPath: string): void => {
  if (typeof document === 'undefined') return;
  const url = `${CDN_BASE}/${pkg}/${relPath}`;
  if (injectedStylesheets.has(url)) return;
  injectedStylesheets.add(url);
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = url;
  document.head.appendChild(link);
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const normalizeModuleV1 = (mod: unknown): unknown => {
  if (!isRecord(mod)) return mod;
  const keys = Object.keys(mod);
  if (keys.length === 1 && keys[0] === 'default') {
    const def = mod.default;
    if (isRecord(def) && !Array.isArray(def)) return def;
    return def;
  }
  const def = mod.default;
  if (isRecord(def) && !Array.isArray(def)) {
    return { ...mod, ...def };
  }
  return mod;
};

const resolveV1 = async (
  specs: DependencySpecV1[],
  reactVersion?: string,
): Promise<DependencyResolution> => {
  const sorted = [...specs].sort((a, b) => a.label.localeCompare(b.label));
  const loaded = await Promise.all(
    sorted.map(async (spec) => {
      const { module, resolved, source } = await loadModule(
        spec.package,
        undefined,
        reactVersion,
      );
      return {
        spec,
        binding: normalizeModuleV1(module),
        resolved,
        source,
      };
    }),
  );
  const modules = Object.fromEntries(
    loaded.map(({ spec, binding }) => [spec.label, binding]),
  );
  const resolved: ResolvedDependencyInfo[] = loaded.map(
    ({ spec, resolved: r, source }) => ({
      label: spec.label,
      requested: spec.package,
      resolved: r,
      source,
    }),
  );
  return { modules, resolved };
};

const extractV2Binding = (
  mod: Record<string, unknown>,
  importSpec: DependencyImportBinding | undefined,
): unknown => {
  if (importSpec === undefined) return undefined;
  if (importSpec === 'default') return mod.default;
  if (importSpec === '*') return { ...mod };
  if (Array.isArray(importSpec)) {
    return Object.fromEntries(importSpec.map((name) => [name, mod[name]]));
  }
  if (!importSpec || typeof importSpec !== 'object') return undefined;

  const out: Record<string, unknown> = {};
  if (importSpec.default) {
    out[importSpec.default] = mod.default;
  }
  if (Array.isArray(importSpec.named)) {
    for (const name of importSpec.named) out[name] = mod[name];
  } else if (importSpec.named && typeof importSpec.named === 'object') {
    for (const [orig, local] of Object.entries(importSpec.named)) {
      out[local] = mod[orig];
    }
  }
  return out;
};

const resolveV2 = async (
  specs: DependencySpecV2[],
  reactVersion?: string,
): Promise<DependencyResolution> => {
  const modules: Record<string, unknown> = {};
  const resolvedList: ResolvedDependencyInfo[] = [];

  await Promise.all(
    specs.map(async (spec) => {
      const imports = Array.isArray(spec.imports) ? spec.imports : [];
      const stylesheets = Array.isArray(spec.stylesheets)
        ? spec.stylesheets
        : [];

      if (imports.length > 0) {
        await Promise.all(
          imports.map(async (imp) => {
            const { module, resolved, source } = await loadModule(
              spec.package,
              imp.subpath,
              reactVersion,
            );
            const binding = extractV2Binding(module, imp.import);
            if (binding !== undefined) {
              modules[imp.as] = binding;
            }
            resolvedList.push({
              label: imp.as,
              requested: imp.subpath
                ? `${spec.package}/${imp.subpath}`
                : spec.package,
              resolved,
              source,
            });
          }),
        );
      } else if (stylesheets.length === 0) {
        const { resolved, source } = await loadModule(
          spec.package,
          undefined,
          reactVersion,
        );
        resolvedList.push({
          label: `(side effect) ${spec.package}`,
          requested: spec.package,
          resolved,
          source,
        });
      }

      for (const sheet of stylesheets) injectStylesheet(spec.package, sheet);
    }),
  );

  resolvedList.sort((a, b) => a.label.localeCompare(b.label));
  return { modules, resolved: resolvedList };
};

const isV1Spec = (spec: DependencySpec): spec is DependencySpecV1 =>
  'label' in spec;

export interface ResolveDependenciesOptions {
  reactVersion?: string;
}

export const resolveDependencies = async (
  specs: DependencySpec[] | undefined,
  options: ResolveDependenciesOptions = {},
): Promise<DependencyResolution> => {
  if (!specs || specs.length === 0) {
    return { modules: {}, resolved: [] };
  }
  const { reactVersion } = options;
  const v1 = specs.filter(isV1Spec);
  const v2 = specs.filter((spec): spec is DependencySpecV2 => !isV1Spec(spec));
  if (v2.length === 0) return resolveV1(v1, reactVersion);
  if (v1.length === 0) return resolveV2(v2, reactVersion);
  const [a, b] = await Promise.all([
    resolveV1(v1, reactVersion),
    resolveV2(v2, reactVersion),
  ]);
  return {
    modules: { ...a.modules, ...b.modules },
    resolved: [...a.resolved, ...b.resolved],
  };
};

export const __resetDependencyCachesForTest = (): void => {
  moduleCache.clear();
  metaCache.clear();
  bundleImportsCache.clear();
  injectedStylesheets.clear();
  manifestPromise = null;
};

export { extractV2Binding, isReactIncompatibleError, normalizeModuleV1 };
