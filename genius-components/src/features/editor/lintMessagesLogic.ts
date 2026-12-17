import type { LintMessage } from '@/shared/api';
import type { Widget } from '@/shared';
import type {
  FieldMessage,
  FieldMessageSeverity,
} from './inlineCodeEditorLogic';

export const LINT_DEBOUNCE_MS = 400;

const LINTABLE_FIELD_KEYS: ReadonlySet<keyof Widget> = new Set<keyof Widget>([
  'example',
  'jsx',
  'prefab',
]);

export const isLintableField = (fieldKey: keyof Widget): boolean =>
  LINTABLE_FIELD_KEYS.has(fieldKey);

export interface LintFieldMessage extends FieldMessage {
  endColumn?: number;
  endLine?: number;
}

const SEVERITY_BY_LEVEL: Record<LintMessage['severity'], FieldMessageSeverity> =
  {
    1: 'warning',
    2: 'error',
  };

export const toLintFieldMessages = (
  messages: LintMessage[],
): LintFieldMessage[] =>
  messages
    .filter((message) => !message.fatal)
    .map(({ column, endColumn, endLine, line, message, ruleId, severity }) => ({
      column,
      endColumn,
      endLine,
      line,
      message: ruleId ? `${message} (${ruleId})` : message,
      severity: SEVERITY_BY_LEVEL[severity],
    }));
