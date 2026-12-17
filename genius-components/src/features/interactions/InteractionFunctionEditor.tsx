import {
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import type { OnMount } from '@monaco-editor/react';
import type { editor } from 'monaco-editor';

import { isReadonly as isReadonlyDefault } from '@/lib/api';
import {
  DEFAULT_EDITOR_OPTIONS,
  EditorSkeleton,
  useLayoutOnShow,
  useMonacoLeaf,
} from '@/lib/monaco';
import { DiffEditor } from '@/lib/monaco/DiffEditor';
import { useUiStore } from '@/stores/uiStore';
import {
  CollapseIcon,
  ExpandIcon,
  SegmentedControl,
  type SegmentedControlOption,
} from '@/ui';
import { computeInteractionFunctionDelta } from './changes/functionDelta';
import {
  buildInteractionFunctionFrameClassName,
  resolveInteractionFunctionView,
  type InteractionFunctionView,
} from './interactionFunctionEditorLogic';

export interface InteractionFunctionEditorProps {
  isVisible?: boolean;
  onChange: (value: string) => void;
  pristineValue: string;
  readonly?: boolean;
  value: string;
}

export const InteractionFunctionEditor = ({
  isVisible = true,
  onChange,
  pristineValue,
  readonly = isReadonlyDefault,
  value,
}: InteractionFunctionEditorProps): ReactElement => {
  const theme = useUiStore((state) => state.theme);
  const { MonacoEditor } = useMonacoLeaf();

  const [view, setView] = useState<InteractionFunctionView>('edit');
  const [isFullscreen, setIsFullscreen] = useState(false);

  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const monacoTheme = theme === 'dark' ? 'vs-dark' : 'vs';
  const changed = pristineValue !== value;
  const isDiffView = view === 'diff' && changed;

  useLayoutOnShow(editorRef, isVisible);

  useEffect(() => {
    setView((currentView) =>
      resolveInteractionFunctionView(currentView, changed),
    );
  }, [changed]);

  useEffect(() => {
    if (!isDiffView) return;

    editorRef.current = null;
  }, [isDiffView]);

  useEffect(() => {
    if (!isFullscreen) return undefined;

    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setIsFullscreen(false);
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen]);

  useEffect(() => {
    if (isFullscreen) {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      frameRef.current?.focus();
      return undefined;
    }

    const elementToRestore = previousFocusRef.current;
    previousFocusRef.current = null;
    elementToRestore?.focus();
    return undefined;
  }, [isFullscreen]);

  const handleMount: OnMount = (editorInstance) => {
    editorRef.current = editorInstance;
  };

  const delta = isDiffView
    ? computeInteractionFunctionDelta(pristineValue, value)
    : undefined;

  const viewOptions: SegmentedControlOption<InteractionFunctionView>[] = [
    { label: 'Edit', value: 'edit' },
    {
      disabled: !changed,
      label: 'Diff',
      title: changed ? undefined : 'Function matches last save',
      value: 'diff',
    },
  ];

  return (
    <div
      className={buildInteractionFunctionFrameClassName({ isFullscreen })}
      ref={frameRef}
      tabIndex={-1}
    >
      <div className="flex items-center justify-between gap-4 border-b border-border bg-surface-alt px-5 py-3 text-sm text-text-secondary">
        <div className="flex min-w-0 items-baseline gap-5">
          <span className="font-mono font-bold text-text">function</span>
          {isDiffView && delta && (
            <span className="flex min-w-0 items-baseline gap-4 overflow-hidden whitespace-nowrap">
              <span>diff vs last save</span>
              <span className="font-semibold text-success tabular-nums">
                +{delta.added}
              </span>
              <span className="font-semibold text-danger tabular-nums">
                −{delta.removed}
              </span>
            </span>
          )}
        </div>
        <div className="flex items-center gap-4">
          <SegmentedControl
            aria-label="Edit or Diff view"
            monospace
            onChange={setView}
            options={viewOptions}
            value={view}
          />
          <button
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            className="grid h-[22px] w-[22px] flex-none cursor-pointer place-items-center rounded-sm border border-transparent bg-transparent p-0 text-text-secondary hover:bg-surface hover:text-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
            onClick={() => setIsFullscreen((current) => !current)}
            type="button"
          >
            {isFullscreen ? (
              <CollapseIcon className="h-[14px] w-[14px]" />
            ) : (
              <ExpandIcon className="h-[14px] w-[14px]" />
            )}
          </button>
        </div>
      </div>
      <div className="min-h-0 flex-1">
        {isDiffView ? (
          <DiffEditor
            height="100%"
            isVisible={isVisible}
            language="javascript"
            modified={value}
            original={pristineValue}
            theme={monacoTheme}
          />
        ) : (
          <Suspense fallback={<EditorSkeleton />}>
            <MonacoEditor
              language="javascript"
              onChange={(nextValue) => onChange(nextValue ?? '')}
              onMount={handleMount}
              options={{ ...DEFAULT_EDITOR_OPTIONS, readOnly: readonly }}
              theme={monacoTheme}
              value={value}
            />
          </Suspense>
        )}
      </div>
    </div>
  );
};
