import { createContext, lazy, useContext, type ComponentType } from 'react';
import type { DiffEditorProps, EditorProps } from '@monaco-editor/react';

export interface MonacoLeafComponents {
  MonacoDiffEditor: ComponentType<DiffEditorProps>;
  MonacoEditor: ComponentType<EditorProps>;
}

const LazyMonacoEditor = lazy(() =>
  import('./MonacoLeaf').then((module) => ({
    default: module.MonacoEditor,
  })),
);

const LazyMonacoDiffEditor = lazy(() =>
  import('./MonacoLeaf').then((module) => ({
    default: module.MonacoDiffEditor,
  })),
);

export const DEFAULT_MONACO_LEAF_COMPONENTS: MonacoLeafComponents = {
  MonacoDiffEditor: LazyMonacoDiffEditor,
  MonacoEditor: LazyMonacoEditor,
};

export const MonacoLeafContext = createContext<MonacoLeafComponents>(
  DEFAULT_MONACO_LEAF_COMPONENTS,
);

export const useMonacoLeaf = (): MonacoLeafComponents =>
  useContext(MonacoLeafContext);
