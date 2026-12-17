import { afterEach, describe, expect, mock, test } from 'bun:test';

import { resolveDependencies } from '@/lib/dependencies';
import { useDependencyStatusStore } from '@/stores/dependencyStatusStore';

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

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe('useDependencyStatusStore against the real dependency resolver', () => {
  test('a failed resolution reports a failed status for the real store instance', async () => {
    stubFetch(() => Promise.resolve(new Response(null, { status: 404 })));

    await expect(
      resolveDependencies([
        {
          imports: [{ as: 'X', subpath: 'sub' }],
          package: 'some-nonexistent-pkg-xyz',
        },
      ]),
    ).rejects.toThrow();

    expect(
      useDependencyStatusStore.getState().statuses['some-nonexistent-pkg-xyz'],
    ).toEqual({
      message: expect.stringContaining('Failed to load'),
      status: 'failed',
    });
  });
});
