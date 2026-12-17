import {
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import type { Monaco, OnMount } from '@monaco-editor/react';
import type { editor } from 'monaco-editor';

import {
  isReadonly as isReadonlyDefault,
  lintWidgetField as lintWidgetFieldDefault,
} from '@/lib/api';
import { computeLineDelta } from '@/lib/changes';
import { registerPendingFieldWrite } from '@/lib/fields';
import {
  applyLintMarkers,
  applyValidationMarkers,
  configureEditorLanguageDefaults,
  DEFAULT_EDITOR_OPTIONS,
  EditorSkeleton,
  useLayoutOnShow,
  useMonacoLeaf,
} from '@/lib/monaco';
import { validate, type ValidationError } from '@/lib/validation';
import { useEditorStore } from '@/stores/editorStore';
import { useEditorUiStore } from '@/stores/editorUiStore';
import { useUiStore } from '@/stores/uiStore';
import type { Widget } from '@/shared';
import {
  CollapseIcon,
  ExpandIcon,
  SegmentedControl,
  type SegmentedControlOption,
} from '@/ui';
import type { LintMessage } from '@/shared/api';
import { CodeDiffPane, type DiffLayout } from './CodeDiffPane';
import {
  isLintableField,
  LINT_DEBOUNCE_MS,
  toLintFieldMessages,
  type LintFieldMessage,
} from './lintMessagesLogic';
import {
  BANNER_CLASSES,
  buildFrameClassName,
  byAscendingLine,
  chooseCommittedValue,
  DRAFT_WRITE_DEBOUNCE_MS,
  requestsDiffView,
  resolveInitialFieldView,
  resolveRevealLine,
  resolveWorstSeverity,
  SEVERITY_ICON,
  toFieldMessages,
  type FieldView,
  type InlineCodeEditorVariant,
} from './inlineCodeEditorLogic';
import { useFocusTarget } from './useFocusTarget';

export type { InlineCodeEditorVariant } from './inlineCodeEditorLogic';

const DIFF_LAYOUT_OPTIONS: { label: string; value: DiffLayout }[] = [
  { label: 'Unified', value: 'unified' },
  { label: 'Side by side', value: 'split' },
];

export interface InlineCodeEditorProps {
  diffable?: boolean;
  draft: Widget;
  fieldKey: keyof Widget;
  formatBeforeSave?: (value: string) => Promise<string>;
  isVisible?: boolean;
  language: string;
  lintField?: (fieldKey: string, source: string) => Promise<LintMessage[]>;
  readonly?: boolean;
  showHeader?: boolean;
  title: string;
  variant?: InlineCodeEditorVariant;
}

export const InlineCodeEditor = ({
  diffable = true,
  draft,
  fieldKey,
  formatBeforeSave,
  isVisible = true,
  language,
  lintField = lintWidgetFieldDefault,
  readonly = isReadonlyDefault,
  showHeader = true,
  title,
  variant = 'full',
}: InlineCodeEditorProps): ReactElement => {
  const pristine = useEditorStore((state) => state.pristine);
  const setDraftField = useEditorStore((state) => state.setDraftField);
  const focusRequest = useEditorUiStore((state) => state.focusRequest);
  const theme = useUiStore((state) => state.theme);
  const { MonacoEditor } = useMonacoLeaf();

  const { isFocused, ref } = useFocusTarget<HTMLDivElement>(fieldKey);

  const value = String(draft[fieldKey] ?? '');
  const pristineValue = String(pristine?.[fieldKey] ?? '');
  const monacoTheme = theme === 'dark' ? 'vs-dark' : 'vs';
  const fieldName = String(fieldKey);
  const changed = pristine ? pristine[fieldKey] !== draft[fieldKey] : false;

  const [fieldErrors, setFieldErrors] = useState<ValidationError[]>(
    () => validate(fieldKey, value, { widget: draft }).errors,
  );
  const [lintMessages, setLintMessages] = useState<LintFieldMessage[]>([]);
  const lintRequestRef = useRef(0);
  const lintMarkersAppliedRef = useRef(false);
  const [view, setView] = useState<FieldView>(() =>
    resolveInitialFieldView({
      diffable,
      draft,
      fieldKey,
      fieldName,
      focusRequest: useEditorUiStore.getState().focusRequest,
      pristine: useEditorStore.getState().pristine,
    }),
  );
  const [diffLayout, setDiffLayout] = useState<DiffLayout>('unified');
  const [isFullscreen, setIsFullscreen] = useState(false);

  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<Monaco | null>(null);
  const writeTimeoutRef = useRef<number | undefined>(undefined);

  const latestTextRef = useRef(value);
  const lastCommittedValueRef = useRef<string | null>(null);

  useLayoutOnShow(editorRef, isVisible);

  const isDiffView = diffable && view === 'diff';

  const applyMarkers = useCallback(
    (text: string): void => {
      const errors = validate(fieldKey, text, { widget: draft }).errors;
      setFieldErrors(errors);

      const monaco = monacoRef.current;
      const model = editorRef.current?.getModel() ?? null;
      if (!monaco) {
        return;
      }

      applyValidationMarkers(monaco, model, errors);
    },
    [draft, fieldKey],
  );

  const applyMarkersRef = useRef(applyMarkers);
  applyMarkersRef.current = applyMarkers;

  const flushRef = useRef<(() => void) | undefined>(undefined);
  flushRef.current = (): void => {
    if (writeTimeoutRef.current === undefined) {
      return;
    }
    window.clearTimeout(writeTimeoutRef.current);
    writeTimeoutRef.current = undefined;
    const text = latestTextRef.current;
    lastCommittedValueRef.current = text;
    setDraftField(fieldKey, text);
  };

  const commitRef = useRef<(() => Promise<void>) | undefined>(undefined);
  commitRef.current = async () => {
    const editorInstance = editorRef.current;
    if (!editorInstance || readonly) {
      return;
    }

    const currentValue = editorInstance.getValue();
    const formatted = formatBeforeSave
      ? await formatBeforeSave(currentValue)
      : currentValue;

    const nextValue =
      formatted.trim() || !currentValue.trim() ? formatted : currentValue;

    if (nextValue !== currentValue) {
      const model = editorInstance.getModel();
      if (model) {
        editorInstance.executeEdits('', [
          {
            range: model.getFullModelRange(),
            text: nextValue,
            forceMoveMarkers: true,
          },
        ]);
        editorInstance.pushUndoStop();
      }
    }

    window.clearTimeout(writeTimeoutRef.current);
    writeTimeoutRef.current = undefined;
    latestTextRef.current = nextValue;
    lastCommittedValueRef.current = nextValue;
    setDraftField(fieldKey, nextValue);
    applyMarkers(nextValue);
  };

  const onMount: OnMount = (editorInstance, monaco) => {
    editorRef.current = editorInstance;
    monacoRef.current = monaco;

    configureEditorLanguageDefaults(monaco);

    editorInstance.addCommand(
      monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS,
      () => {
        void commitRef.current?.();
      },
    );

    editorInstance.onDidBlurEditorText(() => {
      flushRef.current?.();
    });

    editorInstance.onDidChangeModel(() => {
      const model = editorInstance.getModel();
      applyMarkersRef.current(model?.getValue() ?? '');
    });

    applyMarkers(editorInstance.getValue());
  };

  const onChange = (nextValue: string | undefined): void => {
    const text = nextValue ?? '';
    latestTextRef.current = text;

    applyMarkers(text);

    window.clearTimeout(writeTimeoutRef.current);
    writeTimeoutRef.current = window.setTimeout(() => {
      writeTimeoutRef.current = undefined;
      lastCommittedValueRef.current = text;
      setDraftField(fieldKey, text);
    }, DRAFT_WRITE_DEBOUNCE_MS);
  };

  useEffect(() => {
    window.clearTimeout(writeTimeoutRef.current);
    writeTimeoutRef.current = undefined;
    latestTextRef.current = value;
    lastCommittedValueRef.current = value;

    applyMarkers(value);
    setView(
      resolveInitialFieldView({
        diffable,
        draft,
        fieldKey,
        fieldName,
        focusRequest,
        pristine,
      }),
    );

    return () => {
      if (writeTimeoutRef.current === undefined) {
        return;
      }
      window.clearTimeout(writeTimeoutRef.current);
      writeTimeoutRef.current = undefined;
      const pendingText = latestTextRef.current;
      lastCommittedValueRef.current = pendingText;
      setDraftField(fieldKey, pendingText);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- this must re-run only when the field identity itself changes (a persistent editor now swaps field instead of remounting), not on every draft/focusRequest/pristine update, or it would reset view/errors mid-edit and risk a render loop
  }, [fieldKey]);

  useEffect(() => {
    lintRequestRef.current += 1;
    const requestId = lintRequestRef.current;

    if (readonly || !isLintableField(fieldKey)) {
      setLintMessages([]);
      return;
    }

    const timeout = window.setTimeout(() => {
      void lintField(fieldKey, value).then((messages) => {
        if (lintRequestRef.current !== requestId) {
          return;
        }
        setLintMessages(toLintFieldMessages(messages));
      });
    }, LINT_DEBOUNCE_MS);

    return () => window.clearTimeout(timeout);
  }, [fieldKey, lintField, readonly, value]);

  useEffect(() => {
    const monaco = monacoRef.current;
    if (!monaco || isDiffView) {
      return;
    }
    if (lintMessages.length === 0 && !lintMarkersAppliedRef.current) {
      return;
    }
    lintMarkersAppliedRef.current = lintMessages.length > 0;
    applyLintMarkers(
      monaco,
      editorRef.current?.getModel() ?? null,
      lintMessages,
    );
  }, [isDiffView, lintMessages]);

  useEffect(() => {
    if (value === lastCommittedValueRef.current) {
      return;
    }

    window.clearTimeout(writeTimeoutRef.current);
    writeTimeoutRef.current = undefined;
    latestTextRef.current = value;
    lastCommittedValueRef.current = value;

    applyMarkers(value);
  }, [applyMarkers, value]);

  useEffect(() => () => flushRef.current?.(), []);

  useEffect(
    () =>
      registerPendingFieldWrite({
        cancel: () => {
          window.clearTimeout(writeTimeoutRef.current);
          writeTimeoutRef.current = undefined;
        },
        flush: () => flushRef.current?.(),
      }),
    [],
  );

  useEffect(() => {
    if (!diffable) {
      return;
    }
    if (view === 'diff' && !changed) {
      setView('edit');
    }
  }, [changed, diffable, view]);

  useEffect(() => {
    if (!isDiffView) {
      return;
    }

    flushRef.current?.();
    editorRef.current = null;
    monacoRef.current = null;
  }, [isDiffView]);

  useEffect(() => {
    if (!diffable) {
      return;
    }
    if (requestsDiffView(focusRequest, fieldName) && changed) {
      setView('diff');
    }
  }, [changed, diffable, fieldName, focusRequest]);

  useEffect(() => {
    if (!isFullscreen) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        setIsFullscreen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen]);

  useEffect(() => {
    if (!isFullscreen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isFullscreen]);

  useEffect(() => {
    if (isVisible || !isFullscreen) {
      return;
    }

    setIsFullscreen(false);
  }, [isFullscreen, isVisible]);

  const toggleFullscreen = (): void => setIsFullscreen((current) => !current);

  const readLiveEditorValue = (): string | undefined => {
    try {
      return editorRef.current?.getValue();
    } catch {
      return undefined;
    }
  };

  const editorValue = chooseCommittedValue({
    lastCommittedValue: lastCommittedValueRef.current,
    liveValue: readLiveEditorValue(),
    value,
  });

  const fieldMessages = [...toFieldMessages(fieldErrors), ...lintMessages];
  const sortedFieldMessages = [...fieldMessages].sort(byAscendingLine);
  const worstSeverity = resolveWorstSeverity(fieldMessages);

  const diffDelta = isDiffView
    ? computeLineDelta(pristineValue, value)
    : undefined;
  const revealLine = resolveRevealLine(focusRequest, fieldName);

  const fieldViewOptions: SegmentedControlOption<FieldView>[] = [
    { label: 'Edit', value: 'edit' },
    {
      disabled: !changed,
      label: 'Diff',
      title: changed ? undefined : `${title} matches last save`,
      value: 'diff',
    },
  ];

  const activeSeverity = !isDiffView ? worstSeverity : undefined;
  const frameClassName = buildFrameClassName({
    activeSeverity,
    isFocused,
    isFullscreen,
    variant,
  });

  return (
    <div className={frameClassName} ref={ref}>
      {showHeader && (
        <div className="flex items-center justify-between gap-4 border-b border-border bg-surface-alt px-5 py-3 text-sm text-text-secondary">
          <div className="flex min-w-0 items-baseline gap-5">
            <span className="font-mono font-bold text-text">{title}</span>
            {isDiffView && diffDelta && (
              <span className="flex min-w-0 items-baseline gap-4 overflow-hidden whitespace-nowrap">
                <span>diff vs last save</span>
                <span className="font-semibold text-success tabular-nums">
                  +{diffDelta.added}
                </span>
                <span className="font-semibold text-danger tabular-nums">
                  −{diffDelta.removed}
                </span>
              </span>
            )}
          </div>
          <div className="flex items-center gap-4">
            {isDiffView && (
              <SegmentedControl
                aria-label="Diff layout"
                monospace
                onChange={setDiffLayout}
                options={DIFF_LAYOUT_OPTIONS}
                size="compact"
                tone="surface"
                value={diffLayout}
              />
            )}
            {diffable && (
              <SegmentedControl
                aria-label="Edit or Diff view"
                monospace
                onChange={setView}
                options={fieldViewOptions}
                value={view}
              />
            )}
            <button
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
              className="grid h-[22px] w-[22px] flex-none cursor-pointer place-items-center rounded-sm border border-transparent bg-transparent p-0 text-text-secondary hover:bg-surface hover:text-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
              onClick={toggleFullscreen}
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
      )}
      {isDiffView ? (
        <CodeDiffPane
          bordered={false}
          isVisible={isVisible}
          language={language}
          layout={diffLayout}
          modified={value}
          onLayoutChange={setDiffLayout}
          original={pristineValue}
          revealLine={revealLine}
          showHeader={false}
          theme={monacoTheme}
          title={title}
        />
      ) : (
        <div className="min-h-0 flex-1">
          <Suspense fallback={<EditorSkeleton />}>
            <MonacoEditor
              language={language}
              onChange={onChange}
              onMount={onMount}
              options={{ ...DEFAULT_EDITOR_OPTIONS, readOnly: readonly }}
              path={`inline-code-editor://${draft.name}/${fieldName}`}
              theme={monacoTheme}
              value={editorValue}
            />
          </Suspense>
        </div>
      )}
      {!isDiffView && worstSeverity && (
        <div
          aria-live="polite"
          className={`max-h-[6.5rem] flex-none overflow-y-auto border-t-2 px-5 py-4 text-sm ${BANNER_CLASSES[worstSeverity]}`}
          role="status"
        >
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {sortedFieldMessages.map((fieldMessage) => (
              <li
                className="grid grid-cols-[1rem_auto_1fr] items-baseline gap-4"
                key={`${fieldMessage.line ?? ''}:${fieldMessage.column ?? ''}:${fieldMessage.message}`}
              >
                <span aria-hidden="true" className="text-center font-bold">
                  {SEVERITY_ICON[fieldMessage.severity]}
                </span>
                <span className="whitespace-nowrap font-mono font-semibold">
                  {fieldMessage.line !== undefined
                    ? `Line ${fieldMessage.line}`
                    : title}
                </span>
                <span className="min-w-0">{fieldMessage.message}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
