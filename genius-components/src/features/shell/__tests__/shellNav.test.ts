import { describe, expect, test } from 'bun:test';

import { resolveActiveMode, routeForMode } from '../shellNav';

describe('resolveActiveMode', () => {
  test('returns interactions for a pathname starting with /interaction-editor', () => {
    expect(resolveActiveMode('/interaction-editor')).toBe('interactions');
  });

  test('returns interactions for a nested /interaction-editor route', () => {
    expect(resolveActiveMode('/interaction-editor/redirect')).toBe(
      'interactions',
    );
  });

  test('returns components for the component-editor route', () => {
    expect(resolveActiveMode('/component-editor/my-widget')).toBe('components');
  });

  test('returns components for an unrelated pathname', () => {
    expect(resolveActiveMode('/')).toBe('components');
  });

  test('returns components for an unrelated /interactions pathname', () => {
    expect(resolveActiveMode('/interactions')).toBe('components');
  });
});

describe('routeForMode', () => {
  test('maps components to /component-editor', () => {
    expect(routeForMode('components')).toBe('/component-editor');
  });

  test('maps interactions to /interaction-editor', () => {
    expect(routeForMode('interactions')).toBe('/interaction-editor');
  });
});
