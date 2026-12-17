import {
  afterEach,
  beforeEach,
  describe,
  expect,
  mock,
  spyOn,
  test,
} from 'bun:test';

import {
  __resetDependencyCachesForTest,
  extractV2Binding,
  isReactIncompatibleError,
  normalizeModuleV1,
  onDependencyStatusChange,
  resolveDependencies,
} from '../dependencyResolver';
import type {
  DependencyImportBinding,
  DependencyLoadEvent,
  DependencySpec,
  DependencySpecV1,
  DependencySpecV2,
} from '../types';

const CDN_BASE = 'https://esm.sh';
const LOCAL_MANIFEST_URL = '/runtime-modules/manifest.json';

type FetchImpl = (
  input: string | URL | Request,
  init?: RequestInit,
) => Promise<Response>;

const originalFetch = globalThis.fetch;

const stubFetch = (impl: FetchImpl): ReturnType<typeof mock<FetchImpl>> => {
  const fetchMock = Object.assign(mock(impl), { preconnect: () => {} });
  globalThis.fetch = fetchMock;
  return fetchMock;
};

beforeEach(() => {
  __resetDependencyCachesForTest();
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  mock.restore();
});

const urlOf = (input: string | URL | Request): string =>
  typeof input === 'string' ? input : input.toString();

const jsonResponse = (body: unknown): Response =>
  new Response(JSON.stringify(body));

const notFoundResponse = (): Response =>
  new Response('not found', { status: 404, statusText: 'Not Found' });

const headResponse = (headers?: Record<string, string>): Response =>
  new Response(null, { headers, status: 200 });

const catchError = async (promise: Promise<unknown>): Promise<unknown> => {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error('expected the promise to reject, but it resolved');
};

const didNotRejectMatching = async (
  promise: Promise<unknown>,
  isDisqualifying: (error: unknown) => boolean,
): Promise<boolean> => {
  try {
    await promise;
    return true;
  } catch (error) {
    return !isDisqualifying(error);
  }
};

let uniqueCounter = 0;
const uniquePackage = (label: string): string => {
  uniqueCounter += 1;
  return `${label}-${uniqueCounter}`;
};

const buildV1Spec = (
  overrides: Partial<DependencySpecV1> = {},
): DependencySpecV1 => ({
  label: 'Label',
  package: uniquePackage('pkg'),
  ...overrides,
});

describe('resolveDependencies: empty/undefined specs', () => {
  test('undefined specs resolve immediately without calling fetch', async () => {
    const fetchMock = stubFetch(() => {
      throw new Error('fetch should never be called for empty specs');
    });

    const result = await resolveDependencies(undefined);

    expect(result).toEqual({ modules: {}, resolved: [] });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('an empty array resolves immediately without calling fetch', async () => {
    const fetchMock = stubFetch(() => {
      throw new Error('fetch should never be called for empty specs');
    });

    const result = await resolveDependencies([]);

    expect(result).toEqual({ modules: {}, resolved: [] });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('resolveModuleUrl + getManifest', () => {
  test('the manifest is fetched exactly once and memoized across two concurrent V1 specs', async () => {
    const pkgA = uniquePackage('manifest-hit-a');
    const pkgB = uniquePackage('manifest-hit-b');
    let manifestFetchCount = 0;

    stubFetch(async (input) => {
      const url = urlOf(input);
      if (url === LOCAL_MANIFEST_URL) {
        manifestFetchCount += 1;
        return jsonResponse({
          [pkgA]: { url: '/runtime-modules/does-not-exist-a.js' },
          [pkgB]: { url: '/runtime-modules/does-not-exist-b.js' },
        });
      }
      return notFoundResponse();
    });

    const specs: DependencySpec[] = [
      buildV1Spec({ label: 'A', package: pkgA }),
      buildV1Spec({ label: 'B', package: pkgB }),
    ];

    await expect(resolveDependencies(specs)).rejects.toThrow();

    expect(manifestFetchCount).toBe(1);
  });
});

describe('checkReactCompat + satisfiesReactRange', () => {
  test('an incompatible peer range rejects before the HEAD request is ever made', async () => {
    const pkg = uniquePackage('react-incompatible');
    const fetchMock = stubFetch(async (input) => {
      const url = urlOf(input);
      if (url === `${CDN_BASE}/${pkg}/package.json`) {
        return jsonResponse({ peerDependencies: { react: '^17' } });
      }
      return notFoundResponse();
    });

    const error = await catchError(
      resolveDependencies([buildV1Spec({ package: pkg })], {
        reactVersion: '19',
      }),
    );

    expect(isReactIncompatibleError(error)).toBe(true);
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toContain('^17');
    expect((error as Error).message).toContain('React 19');
    expect(
      fetchMock.mock.calls.some(([, init]) => init?.method === 'HEAD'),
    ).toBe(false);
  });

  const rangeMatrix: {
    description: string;
    expectCompatible: boolean;
    range: string | undefined;
    version: string;
  }[] = [
    {
      description: 'a caret range matching the major version is compatible',
      expectCompatible: true,
      range: '^18',
      version: '18',
    },
    {
      description: 'a >= range satisfied by a newer major is compatible',
      expectCompatible: true,
      range: '>=17',
      version: '19',
    },
    {
      description: 'none of several alternatives matching is incompatible',
      expectCompatible: false,
      range: '16 || 17',
      version: '18',
    },
    {
      description: 'a < range excluding the major version is incompatible',
      expectCompatible: false,
      range: '<18',
      version: '19',
    },
    {
      description: 'no peerDependencies.react entry at all is compatible',
      expectCompatible: true,
      range: undefined,
      version: '19',
    },
    {
      description: 'a non-numeric version is compatible (NaN guard)',
      expectCompatible: true,
      range: '^18',
      version: 'canary',
    },
    {
      description:
        'an unrecognized operator combination falls through to incompatible',
      expectCompatible: false,
      range: '~>18',
      version: '19',
    },
  ];

  test.each(rangeMatrix)(
    '$description',
    async ({ expectCompatible, range, version }) => {
      const pkg = uniquePackage('range-matrix');
      stubFetch(async (input, init) => {
        const url = urlOf(input);
        if (url === `${CDN_BASE}/${pkg}/package.json`) {
          return jsonResponse(
            range === undefined ? {} : { peerDependencies: { react: range } },
          );
        }
        if (init?.method === 'HEAD') {
          return notFoundResponse();
        }
        return notFoundResponse();
      });

      const error = await catchError(
        resolveDependencies([buildV1Spec({ package: pkg })], {
          reactVersion: version,
        }),
      );

      expect(isReactIncompatibleError(error)).toBe(!expectCompatible);
    },
  );
});

describe('resolveModuleUrl: remote branch URL shape', () => {
  test('a spec without a subpath resolves to the bare esm.sh URL for the HEAD request', async () => {
    const pkg = uniquePackage('remote-no-subpath');
    const fetchMock = stubFetch(async (input, init) => {
      if (init?.method === 'HEAD') return notFoundResponse();
      return notFoundResponse();
    });

    await expect(
      resolveDependencies([buildV1Spec({ package: pkg })]),
    ).rejects.toThrow(`esm.sh returned 404 for ${pkg}`);

    const headCall = fetchMock.mock.calls.find(
      ([, init]) => init?.method === 'HEAD',
    );
    expect(headCall?.[0]).toBe(`${CDN_BASE}/${pkg}?external=react,react-dom`);
  });

  test('a spec with a subpath resolves to the esm.sh subpath URL for the HEAD request', async () => {
    const pkg = uniquePackage('remote-subpath');
    const fetchMock = stubFetch(async (input, init) => {
      if (init?.method === 'HEAD') return notFoundResponse();
      return notFoundResponse();
    });

    const spec: DependencySpecV2 = {
      imports: [{ as: 'Sub', import: 'default', subpath: 'sub/path' }],
      package: pkg,
    };

    await expect(resolveDependencies([spec])).rejects.toThrow(
      `esm.sh returned 404 for ${pkg}`,
    );

    const headCall = fetchMock.mock.calls.find(
      ([, init]) => init?.method === 'HEAD',
    );
    expect(headCall?.[0]).toBe(
      `${CDN_BASE}/${pkg}/sub/path?external=react,react-dom`,
    );
  });
});

describe('verifyResolvedVersion', () => {
  test('a matching x-esm-path header does not throw at this stage', async () => {
    const pkg = `${uniquePackage('verify-match')}@1.0.0`;
    stubFetch(async (input, init) => {
      if (init?.method === 'HEAD') {
        return headResponse({
          'x-esm-path': `/${pkg}/es2022/index.mjs`,
        });
      }
      return notFoundResponse();
    });

    const isVersionMismatch = (error: unknown): boolean =>
      isReactIncompatibleError(error) ||
      (error instanceof Error &&
        (error.message.includes('resolved to') ||
          error.message.includes('esm.sh returned')));

    const settledWithoutMismatch = await didNotRejectMatching(
      resolveDependencies([buildV1Spec({ package: pkg })]),
      isVersionMismatch,
    );

    expect(settledWithoutMismatch).toBe(true);
  });

  test('a resolved package name that differs from the request rejects with "resolved to"', async () => {
    const pkg = uniquePackage('verify-mismatch');
    stubFetch(async (input, init) => {
      if (init?.method === 'HEAD') {
        return headResponse({ 'x-esm-path': '/other-package@2.0.0/index.mjs' });
      }
      return notFoundResponse();
    });

    await expect(
      resolveDependencies([buildV1Spec({ package: pkg })]),
    ).rejects.toThrow(/resolved to other-package/);
  });

  test('a non-ok HEAD response rejects with "esm.sh returned <status>"', async () => {
    const pkg = uniquePackage('verify-404');
    stubFetch(async (input, init) => {
      if (init?.method === 'HEAD') return notFoundResponse();
      return notFoundResponse();
    });

    await expect(
      resolveDependencies([buildV1Spec({ package: pkg })]),
    ).rejects.toThrow(`esm.sh returned 404 for ${pkg}`);
  });

  test('a TypeError thrown by the HEAD fetch is swallowed and resolution proceeds', async () => {
    const pkg = uniquePackage('verify-typeerror');
    stubFetch(async (input, init) => {
      if (init?.method === 'HEAD') {
        throw new TypeError('Failed to fetch');
      }
      return notFoundResponse();
    });

    const isVersionMismatch = (error: unknown): boolean =>
      isReactIncompatibleError(error) ||
      (error instanceof Error &&
        (error.message.includes('resolved to') ||
          error.message.includes('esm.sh returned')));

    const settledWithoutMismatch = await didNotRejectMatching(
      resolveDependencies([buildV1Spec({ package: pkg })]),
      isVersionMismatch,
    );

    expect(settledWithoutMismatch).toBe(true);
  });
});

describe('checkBundleReactCompat + extractReactImports', () => {
  const stubRemoteWithBundle = (pkg: string, bundleText: string): void => {
    stubFetch(async (input, init) => {
      const url = urlOf(input);
      if (init?.method === 'HEAD') return headResponse();
      if (url === `${CDN_BASE}/${pkg}?external=react,react-dom`) {
        return new Response(bundleText);
      }
      return notFoundResponse();
    });
  };

  test('named imports of React-19-only APIs reject, listing them', async () => {
    const pkg = uniquePackage('bundle-named');
    stubRemoteWithBundle(pkg, 'import { use, useId } from "react";');

    await expect(
      resolveDependencies([buildV1Spec({ package: pkg })], {
        reactVersion: '18',
      }),
    ).rejects.toThrow(/use \(added in React 19\)/);
  });

  test('namespace-style react usage rejects, listing the offending member', async () => {
    const pkg = uniquePackage('bundle-namespace');
    stubRemoteWithBundle(
      pkg,
      'import * as React from "react"; React.useOptimistic();',
    );

    await expect(
      resolveDependencies([buildV1Spec({ package: pkg })], {
        reactVersion: '18',
      }),
    ).rejects.toThrow(/useOptimistic \(added in React 19\)/);
  });

  test('an aliased import is matched against its original name; a compatible alias does not throw', async () => {
    const pkg = uniquePackage('bundle-alias');
    stubRemoteWithBundle(pkg, 'import { useState as s } from "react";');

    const error = await catchError(
      resolveDependencies([buildV1Spec({ package: pkg })], {
        reactVersion: '18',
      }),
    );

    expect(isReactIncompatibleError(error)).toBe(false);
  });

  test('React 19 permits the "use" hook', async () => {
    const pkg = uniquePackage('bundle-react19');
    stubRemoteWithBundle(pkg, 'import { use } from "react";');

    const error = await catchError(
      resolveDependencies([buildV1Spec({ package: pkg })], {
        reactVersion: '19',
      }),
    );

    expect(isReactIncompatibleError(error)).toBe(false);
  });

  test('a non-ok bundle fetch yields an empty import set and never throws for react compatibility', async () => {
    const pkg = uniquePackage('bundle-fetch-notok');
    stubFetch(async (input, init) => {
      if (init?.method === 'HEAD') return headResponse();
      return notFoundResponse();
    });

    const error = await catchError(
      resolveDependencies([buildV1Spec({ package: pkg })], {
        reactVersion: '18',
      }),
    );

    expect(isReactIncompatibleError(error)).toBe(false);
  });

  test('a bundle fetch that throws also yields an empty import set and never throws for react compatibility', async () => {
    const pkg = uniquePackage('bundle-fetch-throws');
    stubFetch(async (input, init) => {
      if (init?.method === 'HEAD') return headResponse();
      throw new Error('network exploded');
    });

    const error = await catchError(
      resolveDependencies([buildV1Spec({ package: pkg })], {
        reactVersion: '18',
      }),
    );

    expect(isReactIncompatibleError(error)).toBe(false);
  });
});

describe('onDependencyStatusChange + describeLoadFailure', () => {
  test('a failing resolve reports loading then failed with a descriptive message; unsubscribe stops further notifications', async () => {
    const pkg = uniquePackage('status-listener-fail');
    stubFetch(async (input, init) => {
      if (init?.method === 'HEAD') return notFoundResponse();
      return notFoundResponse();
    });

    const events: DependencyLoadEvent[] = [];
    const unsubscribe = onDependencyStatusChange((event) => events.push(event));

    await expect(
      resolveDependencies([buildV1Spec({ package: pkg })]),
    ).rejects.toThrow();

    expect(events).toHaveLength(2);
    expect(events[0]).toEqual({ packageSpec: pkg, status: 'loading' });
    expect(events[1]).toEqual({
      message: expect.stringMatching(new RegExp(`^Failed to load ${pkg} — `)),
      packageSpec: pkg,
      status: 'failed',
    });

    unsubscribe();

    const pkg2 = uniquePackage('status-listener-fail-after-unsub');
    stubFetch(async (input, init) => {
      if (init?.method === 'HEAD') return notFoundResponse();
      return notFoundResponse();
    });

    await expect(
      resolveDependencies([buildV1Spec({ package: pkg2 })]),
    ).rejects.toThrow();

    expect(events).toHaveLength(2);
  });

  test('a REACT_INCOMPATIBLE error is re-thrown without emitting a failed status event', async () => {
    const pkg = uniquePackage('status-listener-incompatible');
    stubFetch(async (input) => {
      const url = urlOf(input);
      if (url === `${CDN_BASE}/${pkg}/package.json`) {
        return jsonResponse({ peerDependencies: { react: '^17' } });
      }
      return notFoundResponse();
    });

    const events: DependencyLoadEvent[] = [];
    const unsubscribe = onDependencyStatusChange((event) => events.push(event));

    const error = await catchError(
      resolveDependencies([buildV1Spec({ package: pkg })], {
        reactVersion: '19',
      }),
    );

    expect(isReactIncompatibleError(error)).toBe(true);
    expect(events).toEqual([{ packageSpec: pkg, status: 'loading' }]);

    unsubscribe();
  });
});

describe('normalizeModuleV1 (exported pure helper)', () => {
  test('a single "default" key whose value is an object returns that object', () => {
    const def = { widgetName: 'OnlyDefault' };

    expect(normalizeModuleV1({ default: def })).toBe(def);
  });

  test('a single "default" key whose value is a primitive returns that primitive', () => {
    expect(normalizeModuleV1({ default: 'PlainString' })).toBe('PlainString');
  });

  test('a "default" object alongside named exports spreads the default over the module', () => {
    const result = normalizeModuleV1({ b: 2, default: { a: 1 } });

    expect(result).toEqual({ a: 1, b: 2, default: { a: 1 } });
  });

  test('an array default is returned as-is, not treated as a spreadable record', () => {
    const arrayDefault = [1, 2, 3];

    expect(normalizeModuleV1({ default: arrayDefault })).toBe(arrayDefault);
  });

  test('a non-record module value passes through unchanged', () => {
    expect(normalizeModuleV1('not-a-record')).toBe('not-a-record');
    expect(normalizeModuleV1(null)).toBe(null);
    expect(normalizeModuleV1(undefined)).toBe(undefined);
  });

  test('a non-spreadable default alongside named exports returns the module untouched', () => {
    const mod = { default: 'PlainString', named: 1 };

    expect(normalizeModuleV1(mod)).toBe(mod);
  });
});

describe('extractV2Binding (exported pure helper)', () => {
  const mod: Record<string, unknown> = {
    a: 'A',
    b: 'B',
    default: 'DEFAULT',
    orig: 'ORIG',
  };

  test('undefined import spec yields undefined', () => {
    expect(extractV2Binding(mod, undefined)).toBeUndefined();
  });

  test('"default" import spec yields the module default export', () => {
    expect(extractV2Binding(mod, 'default')).toBe('DEFAULT');
  });

  test('"*" import spec yields a shallow copy of the whole module', () => {
    const result = extractV2Binding(mod, '*');

    expect(result).toEqual(mod);
    expect(result).not.toBe(mod);
  });

  test('an array import spec picks the named members into an object keyed by their own names', () => {
    const importSpec: DependencyImportBinding = ['a', 'b'];

    expect(extractV2Binding(mod, importSpec)).toEqual({ a: 'A', b: 'B' });
  });

  test('a { default, named: [] } spec renames the default and picks named members by their own names', () => {
    const importSpec: DependencyImportBinding = { default: 'D', named: ['a'] };

    expect(extractV2Binding(mod, importSpec)).toEqual({
      D: 'DEFAULT',
      a: 'A',
    });
  });

  test('a { named: {} } spec renames each named member from its original key to its local alias', () => {
    const importSpec: DependencyImportBinding = { named: { orig: 'local' } };

    expect(extractV2Binding(mod, importSpec)).toEqual({ local: 'ORIG' });
  });

  test('an object spec with neither default nor named yields an empty object', () => {
    const importSpec: DependencyImportBinding = {};

    expect(extractV2Binding(mod, importSpec)).toEqual({});
  });
});

const fixturePath = (fileName: string): string =>
  new URL(`./fixtures/${fileName}`, import.meta.url).pathname;

describe('resolveDependencies: V1/V2 routing and merging (real local-module resolution)', () => {
  const buildManifestStub = (
    entries: Record<string, string>,
  ): ReturnType<typeof mock<FetchImpl>> =>
    stubFetch(async (input) => {
      const url = urlOf(input);
      if (url === LOCAL_MANIFEST_URL) {
        const manifest = Object.fromEntries(
          Object.entries(entries).map(([pkg, path]) => [pkg, { url: path }]),
        );
        return jsonResponse(manifest);
      }
      return notFoundResponse();
    });

  test('all-V1 specs route through resolveV1 and resolve real local modules', async () => {
    const pkgA = uniquePackage('routing-v1-a');
    const pkgB = uniquePackage('routing-v1-b');
    buildManifestStub({
      [pkgA]: fixturePath('v1FixtureA.mjs'),
      [pkgB]: fixturePath('v1FixtureB.mjs'),
    });

    const result = await resolveDependencies([
      buildV1Spec({ label: 'Alpha', package: pkgA }),
      buildV1Spec({ label: 'Beta', package: pkgB }),
    ]);

    expect(result.modules).toEqual({
      Alpha: { name: 'FixtureA' },
      Beta: { name: 'FixtureB' },
    });
    expect(result.resolved).toEqual([
      { label: 'Alpha', requested: pkgA, resolved: pkgA, source: 'local' },
      { label: 'Beta', requested: pkgB, resolved: pkgB, source: 'local' },
    ]);
  });

  test('all-V2 specs route through resolveV2 and resolve real local modules', async () => {
    const pkg = uniquePackage('routing-v2');
    buildManifestStub({ [pkg]: fixturePath('v2Fixture.mjs') });

    const spec: DependencySpecV2 = {
      imports: [
        { as: 'Info', import: 'default' },
        { as: 'Helper', import: ['helper'] },
      ],
      package: pkg,
    };

    const result = await resolveDependencies([spec]);

    expect(result.modules).toEqual({
      Helper: { helper: 'helper-value' },
      Info: { info: 'v2-default' },
    });
    expect(result.resolved).toEqual([
      { label: 'Helper', requested: pkg, resolved: pkg, source: 'local' },
      { label: 'Info', requested: pkg, resolved: pkg, source: 'local' },
    ]);
  });

  test('a mix of V1 and V2 specs merges both resolutions', async () => {
    const v1Pkg = uniquePackage('routing-mixed-v1');
    const v2Pkg = uniquePackage('routing-mixed-v2');
    buildManifestStub({
      [v1Pkg]: fixturePath('v1FixtureA.mjs'),
      [v2Pkg]: fixturePath('v2Fixture.mjs'),
    });

    const v2Spec: DependencySpecV2 = {
      imports: [{ as: 'Info', import: 'default' }],
      package: v2Pkg,
    };

    const result = await resolveDependencies([
      buildV1Spec({ label: 'Alpha', package: v1Pkg }),
      v2Spec,
    ]);

    expect(result.modules).toEqual({
      Alpha: { name: 'FixtureA' },
      Info: { info: 'v2-default' },
    });
    expect(
      result.resolved.map((entry: { label: string }) => entry.label),
    ).toEqual(['Alpha', 'Info']);
  });
});

describe('resolveV2: side-effect imports and stylesheet injection', () => {
  test('a V2 spec with no imports and no stylesheets is resolved as a side effect import', async () => {
    const pkg = uniquePackage('routing-side-effect');
    stubFetch(async (input) => {
      const url = urlOf(input);
      if (url === LOCAL_MANIFEST_URL) {
        return jsonResponse({ [pkg]: { url: fixturePath('v2Fixture.mjs') } });
      }
      return notFoundResponse();
    });

    const spec: DependencySpecV2 = { package: pkg };

    const result = await resolveDependencies([spec]);

    expect(result.modules).toEqual({});
    expect(result.resolved).toEqual([
      {
        label: `(side effect) ${pkg}`,
        requested: pkg,
        resolved: pkg,
        source: 'local',
      },
    ]);
  });

  test('stylesheets are injected as <link> elements alongside a normal import', async () => {
    const pkg = uniquePackage('routing-stylesheet');
    stubFetch(async (input) => {
      const url = urlOf(input);
      if (url === LOCAL_MANIFEST_URL) {
        return jsonResponse({ [pkg]: { url: fixturePath('v2Fixture.mjs') } });
      }
      return notFoundResponse();
    });
    const appendChildSpy = spyOn(
      document.head,
      'appendChild',
    ).mockImplementation((node) => node);

    const spec: DependencySpecV2 = {
      imports: [{ as: 'Info', import: 'default' }],
      package: pkg,
      stylesheets: ['theme.css'],
    };

    await resolveDependencies([spec]);

    expect(appendChildSpy).toHaveBeenCalledTimes(1);
    const [appended] = appendChildSpy.mock.calls[0];
    if (!(appended instanceof HTMLLinkElement)) {
      throw new Error('expected a link element to have been appended');
    }
    expect(appended.rel).toBe('stylesheet');
    expect(appended.href).toBe(`${CDN_BASE}/${pkg}/theme.css`);
  });
});
