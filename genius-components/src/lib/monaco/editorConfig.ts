import type { Monaco } from '@monaco-editor/react';
import type { editor } from 'monaco-editor';

export interface MonacoValidationError {
  column?: number;
  line?: number;
  message: string;
}

export const DEFAULT_EDITOR_OPTIONS: editor.IStandaloneEditorConstructionOptions =
  {
    automaticLayout: true,
    fontSize: 14,
    lineNumbers: 'on',
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
    tabSize: 2,
    wordWrap: 'on',
  };

export const configureEditorLanguageDefaults = (monaco: Monaco): void => {
  monaco.languages.typescript.javascriptDefaults.setDiagnosticsOptions({
    noSemanticValidation: true,
    noSyntaxValidation: false,
  });

  monaco.languages.typescript.javascriptDefaults.setCompilerOptions({
    allowJs: true,
    allowNonTsExtensions: true,
    esModuleInterop: true,
    jsx: monaco.languages.typescript.JsxEmit.React,
    module: monaco.languages.typescript.ModuleKind.CommonJS,
    moduleResolution: monaco.languages.typescript.ModuleResolutionKind.NodeJs,
    noEmit: true,
    reactNamespace: 'React',
    target: monaco.languages.typescript.ScriptTarget.ES2020,
    typeRoots: ['node_modules/@types'],
  });

  monaco.languages.json.jsonDefaults.setDiagnosticsOptions({ validate: false });
};

const VALIDATION_MARKER_OWNER = 'widget-validation';

export const applyValidationMarkers = (
  monaco: Monaco,
  model: editor.ITextModel | null,
  errors: MonacoValidationError[],
): void => {
  if (!model) return;

  const markers: editor.IMarkerData[] = errors.map(
    ({ column, line, message }) => {
      const lineNumber = line ?? 1;
      const startColumn = column ?? 1;

      return {
        endColumn: startColumn + 1,
        endLineNumber: lineNumber,
        message,
        severity: monaco.MarkerSeverity.Error,
        startColumn,
        startLineNumber: lineNumber,
      };
    },
  );

  monaco.editor.setModelMarkers(model, VALIDATION_MARKER_OWNER, markers);
};

const LINT_MARKER_OWNER = 'widget-lint';

export interface MonacoLintMessage extends MonacoValidationError {
  endColumn?: number;
  endLine?: number;
  severity: 'error' | 'warning';
}

export const applyLintMarkers = (
  monaco: Monaco,
  model: editor.ITextModel | null,
  messages: MonacoLintMessage[],
): void => {
  if (!model) return;

  const markers: editor.IMarkerData[] = messages.map(
    ({ column, endColumn, endLine, line, message, severity }) => {
      const lineNumber = line ?? 1;
      const startColumn = column ?? 1;

      return {
        endColumn: endColumn ?? startColumn + 1,
        endLineNumber: endLine ?? lineNumber,
        message,
        severity:
          severity === 'error'
            ? monaco.MarkerSeverity.Error
            : monaco.MarkerSeverity.Warning,
        startColumn,
        startLineNumber: lineNumber,
      };
    },
  );

  monaco.editor.setModelMarkers(model, LINT_MARKER_OWNER, markers);
};
