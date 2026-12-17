import { beforeEach, describe, expect, test } from 'bun:test';

import { redirectToComponentEditor } from '../redirectToComponentEditor';

beforeEach(() => {
  window.location.hash = '';
});

describe('redirectToComponentEditor', () => {
  test('redirects to the bare component-editor route when there is no hash', () => {
    const response = redirectToComponentEditor();

    expect(response.status).toBe(302);
    expect(response.headers.get('Location')).toBe('/component-editor');
  });

  test('redirects to the param route for a legacy #Name hash', () => {
    window.location.hash = '#Button';

    const response = redirectToComponentEditor();

    expect(response.headers.get('Location')).toBe('/component-editor/Button');
  });

  test('URL-encodes a decoded hash before building the redirect target', () => {
    window.location.hash = '#widget%20a';

    const response = redirectToComponentEditor();

    expect(response.headers.get('Location')).toBe(
      '/component-editor/widget%20a',
    );
  });

  test('falls back to the bare component-editor route for a malformed hash instead of throwing', () => {
    window.location.hash = '#100%';

    expect(() => redirectToComponentEditor()).not.toThrow();
    expect(redirectToComponentEditor().headers.get('Location')).toBe(
      '/component-editor',
    );
  });
});
