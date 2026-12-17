import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { cleanup, render, waitFor } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import type { ReactElement } from 'react';

import { useLegacyHashRedirect } from '../useLegacyHashRedirect';

const HashRedirectProbe = (): ReactElement | null => {
  useLegacyHashRedirect();
  return null;
};

const buildRouter = () =>
  createMemoryRouter([{ Component: HashRedirectProbe, path: '*' }], {
    initialEntries: ['/component-editor'],
  });

beforeEach(() => {
  window.location.hash = '';
});

afterEach(() => {
  cleanup();
});

describe('useLegacyHashRedirect', () => {
  test('redirects a legacy hash to the component-editor param route once', async () => {
    window.location.hash = '#widget-a';
    const router = buildRouter();

    render(<RouterProvider router={router} />);

    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/component-editor/widget-a'),
    );
    expect(window.location.hash).toBe('');
  });

  test('does nothing when there is no hash', () => {
    const router = buildRouter();

    render(<RouterProvider router={router} />);

    expect(router.state.location.pathname).toBe('/component-editor');
  });

  test('URL-encodes the component name taken from the hash', async () => {
    window.location.hash = '#widget a/b';
    const router = buildRouter();

    render(<RouterProvider router={router} />);

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(
        '/component-editor/widget%20a%2Fb',
      ),
    );
  });

  test('treats a malformed percent-encoded hash as no hash instead of crashing', () => {
    window.location.hash = '#100%';
    const router = buildRouter();

    expect(() => render(<RouterProvider router={router} />)).not.toThrow();
    expect(router.state.location.pathname).toBe('/component-editor');
  });
});
