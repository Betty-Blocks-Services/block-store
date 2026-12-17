import {
  Suspense,
  useCallback,
  useEffect,
  useRef,
  type ReactElement,
} from 'react';
import type {
  DiffOnMount,
  MonacoDiffEditor as MonacoDiffEditorInstance,
} from '@monaco-editor/react';
import type { editor } from 'monaco-editor';

import { buildDiffEditorOptions } from './diffEditorOptions';
import { EditorSkeleton } from './EditorSkeleton';
import { useMonacoLeaf } from './monacoLeafSlots';
import { useLayoutOnShow } from './useLayoutOnShow';

export interface DiffEditorProps {
  height?: string;
  isVisible?: boolean;
  language: string;
  modified: string;
  original: string;
  renderSideBySide?: boolean;
  revealLine?: number;
  theme?: string;
}

export const DiffEditor = ({
  height = '100%',
  isVisible = true,
  language,
  modified,
  original,
  renderSideBySide = true,
  revealLine,
  theme = 'vs-dark',
}: DiffEditorProps): ReactElement => {
  const { MonacoDiffEditor } = useMonacoLeaf();

  const editorRef = useRef<MonacoDiffEditorInstance | null>(null);
  const modelRef = useRef<editor.IDiffEditorModel | null>(null);

  useLayoutOnShow(editorRef, isVisible);

  const onMount: DiffOnMount = useCallback(
    (editorInstance) => {
      editorRef.current = editorInstance;
      modelRef.current = editorInstance.getModel();

      if (revealLine === undefined) return;
      editorInstance.getModifiedEditor().revealLineInCenter(revealLine);
    },
    [revealLine],
  );

  useEffect(() => {
    if (revealLine === undefined) return;
    editorRef.current?.getModifiedEditor().revealLineInCenter(revealLine);
  }, [revealLine]);

  useEffect(
    () => () => {
      const instance = editorRef.current;
      const model = modelRef.current;
      editorRef.current = null;
      modelRef.current = null;

      instance?.setModel(null);
      model?.original.dispose();
      model?.modified.dispose();
    },
    [],
  );

  return (
    <Suspense fallback={<EditorSkeleton />}>
      <MonacoDiffEditor
        height={height}
        keepCurrentModifiedModel
        keepCurrentOriginalModel
        language={language}
        modified={modified}
        onMount={onMount}
        options={buildDiffEditorOptions(renderSideBySide)}
        original={original}
        theme={theme}
      />
    </Suspense>
  );
};
