import type { editor } from 'monaco-editor';

export const buildDiffEditorOptions = (
  renderSideBySide: boolean,
): editor.IDiffEditorConstructionOptions => ({
  automaticLayout: true,
  compactMode: !renderSideBySide,
  fontSize: 14,
  minimap: { enabled: false },
  readOnly: true,
  renderSideBySide,
  scrollBeyondLastLine: false,
  useInlineViewWhenSpaceIsLimited: false,
  wordWrap: 'on',
});
