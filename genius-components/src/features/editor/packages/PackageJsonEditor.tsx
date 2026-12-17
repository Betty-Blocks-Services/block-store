import {
  Suspense,
  useEffect,
  useRef,
  useState,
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
import { jsonValidator, type ValidationError } from '@/lib/validation';
import { useUiStore } from '@/stores/uiStore';
import { ValidationErrors } from '@/ui';

const WRITE_DEBOUNCE_MS = 300;

export interface PackageJsonEditorProps {
  isVisible?: boolean;
  onChange: (value: Record<string, unknown>) => void;
  packageSpec: string;
  value: Record<string, unknown>;
}

const isPlainRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const PackageJsonEditor = ({
  isVisible = true,
  onChange,
  packageSpec,
  value,
}: PackageJsonEditorProps): ReactElement => {
  const theme = useUiStore((state) => state.theme);
  const monacoTheme = theme === 'dark' ? 'vs-dark' : 'vs';
  const { MonacoEditor } = useMonacoLeaf();

  const serialized = JSON.stringify(value, null, 2);

  const [text, setText] = useState(serialized);
  const [errors, setErrors] = useState<ValidationError[]>([]);

  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<Monaco | null>(null);
  const writeTimeoutRef = useRef<number | undefined>(undefined);
  const latestTextRef = useRef(serialized);
  const lastEmitted = useRef(serialized);

  useLayoutOnShow(editorRef, isVisible);

  const applyMarkers = (candidate: string): ValidationError[] => {
    const result = jsonValidator(candidate, { key: 'dependencies' });
    setErrors(result.errors);

    const monaco = monacoRef.current;
    const model = editorRef.current?.getModel() ?? null;
    if (monaco) {
      applyValidationMarkers(monaco, model, result.errors);
    }

    return result.errors;
  };

  const commit = (candidate: string): void => {
    if (applyMarkers(candidate).length > 0) return;

    const parsed: unknown = JSON.parse(candidate);
    if (!isPlainRecord(parsed)) return;

    lastEmitted.current = JSON.stringify(parsed, null, 2);
    onChange(parsed);
  };

  const flushRef = useRef<(() => void) | null>(null);
  flushRef.current = (): void => {
    if (writeTimeoutRef.current === undefined) return;
    window.clearTimeout(writeTimeoutRef.current);
    writeTimeoutRef.current = undefined;
    commit(latestTextRef.current);
  };

  const onMount: OnMount = (editorInstance, monaco) => {
    editorRef.current = editorInstance;
    monacoRef.current = monaco;

    configureEditorLanguageDefaults(monaco);

    editorInstance.onDidBlurEditorText(() => {
      flushRef.current?.();
    });

    applyMarkers(editorInstance.getValue());
  };

  const onEditorChange = (nextValue: string | undefined): void => {
    const nextText = nextValue ?? '';
    setText(nextText);
    latestTextRef.current = nextText;
    applyMarkers(nextText);

    window.clearTimeout(writeTimeoutRef.current);
    writeTimeoutRef.current = window.setTimeout(() => {
      writeTimeoutRef.current = undefined;
      commit(nextText);
    }, WRITE_DEBOUNCE_MS);
  };

  useEffect(() => {
    if (serialized === lastEmitted.current) return;

    setText(serialized);
    latestTextRef.current = serialized;
    lastEmitted.current = serialized;
    applyMarkers(serialized);
  }, [serialized]);

  useEffect(() => () => flushRef.current?.(), []);

  const hasErrors = errors.length > 0;

  return (
    <div
      className={`overflow-hidden rounded-sm border bg-surface ${hasErrors ? 'border-danger' : 'border-border'}`}
    >
      <div className="flex items-center justify-between border-b border-border bg-surface-sunken px-4 py-2 text-xs text-text-secondary">
        <span className="font-mono">{packageSpec} · json</span>
      </div>
      <div className="h-[200px]">
        <Suspense fallback={<EditorSkeleton />}>
          <MonacoEditor
            language="json"
            onChange={onEditorChange}
            onMount={onMount}
            options={{ ...DEFAULT_EDITOR_OPTIONS, readOnly: isReadonly }}
            path={`package-json-editor://${packageSpec}`}
            theme={monacoTheme}
            value={text}
          />
        </Suspense>
      </div>
      {hasErrors && (
        <div
          aria-live="polite"
          className="pkg-json-editor-banner max-h-[6.5rem] overflow-y-auto border-t border-danger"
          role="status"
        >
          <ValidationErrors errors={errors} flush />
        </div>
      )}
    </div>
  );
};
