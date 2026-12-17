import {
  Suspense,
  useEffect,
  useRef,
  useState,
  type MutableRefObject,
  type ReactElement,
} from 'react';
import type { Monaco, OnMount } from '@monaco-editor/react';
import type { editor } from 'monaco-editor';

import { isReadonly } from '@/lib/api';
import {
  applyValidationMarkers,
  configureEditorLanguageDefaults,
  DEFAULT_EDITOR_OPTIONS,
  EditorSkeleton,
  useLayoutOnShow,
  useMonacoLeaf,
} from '@/lib/monaco';
import type { OptionObject } from '@/lib/options/normalizedOptions';
import { jsonValidator, type ValidationError } from '@/lib/validation';
import { useUiStore } from '@/stores/uiStore';
import { ValidationErrors } from '@/ui';
import { OPTION_CHIP } from './optionStyles';

const WRITE_DEBOUNCE_MS = 300;

export interface OptionAdvancedEditorProps {
  flushRef?: MutableRefObject<(() => void) | undefined>;
  isVisible?: boolean;
  onChange: (value: OptionObject) => void;
  value: OptionObject;
}

const isPlainRecord = (value: unknown): value is OptionObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const OptionAdvancedEditor = ({
  flushRef,
  isVisible = true,
  onChange,
  value,
}: OptionAdvancedEditorProps): ReactElement => {
  const theme = useUiStore((state) => state.theme);
  const monacoTheme = theme === 'dark' ? 'vs-dark' : 'vs';
  const { MonacoEditor } = useMonacoLeaf();

  const serialized = JSON.stringify(value, null, 2);

  const [text, setText] = useState(serialized);
  const [errors, setErrors] = useState<ValidationError[]>([]);

  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<Monaco | null>(null);
  const writeTimeoutRef = useRef<number | undefined>(undefined);
  const lastEmittedRef = useRef(serialized);

  const pendingFlushRef = useRef<(() => void) | null>(null);

  useLayoutOnShow(editorRef, isVisible);

  const applyMarkers = (candidate: string): ValidationError[] => {
    const result = jsonValidator(candidate, { key: 'params' });
    setErrors(result.errors);

    const monaco = monacoRef.current;
    const model = editorRef.current?.getModel() ?? null;
    if (monaco) {
      applyValidationMarkers(monaco, model, result.errors);
    }

    return result.errors;
  };

  const commit = (candidate: string): void => {
    if (applyMarkers(candidate).length > 0) {
      return;
    }

    const parsed: unknown = JSON.parse(candidate);
    if (!isPlainRecord(parsed)) {
      return;
    }

    lastEmittedRef.current = JSON.stringify(parsed, null, 2);
    onChange(parsed);
  };

  const flushPending = (): void => {
    window.clearTimeout(writeTimeoutRef.current);
    writeTimeoutRef.current = undefined;

    const flush = pendingFlushRef.current;
    pendingFlushRef.current = null;
    flush?.();
  };

  const scheduleCommit = (nextText: string): void => {
    window.clearTimeout(writeTimeoutRef.current);

    const flush = (): void => {
      writeTimeoutRef.current = undefined;
      pendingFlushRef.current = null;
      commit(nextText);
    };

    pendingFlushRef.current = flush;
    writeTimeoutRef.current = window.setTimeout(flush, WRITE_DEBOUNCE_MS);
  };

  const onMount: OnMount = (editorInstance, monaco) => {
    editorRef.current = editorInstance;
    monacoRef.current = monaco;

    configureEditorLanguageDefaults(monaco);

    editorInstance.onDidBlurEditorText(() => flushPending());

    applyMarkers(editorInstance.getValue());
  };

  const onEditorChange = (nextValue: string | undefined): void => {
    const nextText = nextValue ?? '';
    setText(nextText);
    applyMarkers(nextText);
    scheduleCommit(nextText);
  };

  useEffect(() => {
    if (serialized === lastEmittedRef.current) {
      return;
    }

    flushPending();

    setText(serialized);
    setErrors([]);
    lastEmittedRef.current = serialized;
  }, [serialized]);

  useEffect(() => {
    if (!flushRef) {
      return undefined;
    }

    flushRef.current = flushPending;
    return () => {
      if (flushRef.current === flushPending) {
        flushRef.current = undefined;
      }
    };
  });

  useEffect(() => () => flushPending(), []);

  const hasErrors = errors.length > 0;

  return (
    <div
      className={`overflow-hidden rounded-sm border bg-surface ${hasErrors ? 'border-danger' : 'border-border'}`}
    >
      <div className="flex items-center gap-4 border-b border-border bg-surface-alt px-4 py-3 text-xs font-bold tracking-[0.05em] text-text-secondary uppercase">
        Advanced <span className={OPTION_CHIP}>JSON</span>
      </div>
      <div className="h-[240px]">
        <Suspense fallback={<EditorSkeleton />}>
          <MonacoEditor
            language="json"
            onChange={onEditorChange}
            onMount={onMount}
            options={{ ...DEFAULT_EDITOR_OPTIONS, readOnly: isReadonly }}
            theme={monacoTheme}
            value={text}
          />
        </Suspense>
      </div>
      {hasErrors && (
        <div
          aria-live="polite"
          className="option-advanced-banner max-h-[6.5rem] overflow-y-auto border-t border-danger"
          role="status"
        >
          <ValidationErrors errors={errors} flush />
        </div>
      )}
    </div>
  );
};
