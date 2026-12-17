import { describe, expect, test } from 'bun:test';

import { buildDiffEditorOptions } from '../diffEditorOptions';

describe('buildDiffEditorOptions', () => {
  test('enables compact mode when side-by-side rendering is off', () => {
    expect(buildDiffEditorOptions(false)).toEqual({
      automaticLayout: true,
      compactMode: true,
      fontSize: 14,
      minimap: { enabled: false },
      readOnly: true,
      renderSideBySide: false,
      scrollBeyondLastLine: false,
      useInlineViewWhenSpaceIsLimited: false,
      wordWrap: 'on',
    });
  });

  test('disables compact mode when side-by-side rendering is on', () => {
    expect(buildDiffEditorOptions(true)).toEqual({
      automaticLayout: true,
      compactMode: false,
      fontSize: 14,
      minimap: { enabled: false },
      readOnly: true,
      renderSideBySide: true,
      scrollBeyondLastLine: false,
      useInlineViewWhenSpaceIsLimited: false,
      wordWrap: 'on',
    });
  });

  test('enables automatic re-layout so a display:none-hidden pane re-measures on re-show', () => {
    expect(buildDiffEditorOptions(true).automaticLayout).toBe(true);
    expect(buildDiffEditorOptions(false).automaticLayout).toBe(true);
  });
});
