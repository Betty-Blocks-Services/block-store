import type { ValidationError } from '@/lib/validation';
import type { FocusRequest } from '@/stores/editorUiStore';
import type { Widget } from '@/shared';

export const DRAFT_WRITE_DEBOUNCE_MS = 300;

export type InlineCodeEditorVariant = 'embedded' | 'full';

export type FieldView = 'edit' | 'diff';

export type FieldMessageSeverity = 'error' | 'warning';

export interface FieldMessage extends ValidationError {
  severity: FieldMessageSeverity;
}

export const SEVERITY_ICON: Record<FieldMessageSeverity, string> = {
  error: '✕',
  warning: '!',
};

export const FRAME_BORDER_CLASSES: Record<FieldMessageSeverity, string> = {
  error: 'border-danger',
  warning: 'border-warning-solid',
};

export const BANNER_CLASSES: Record<FieldMessageSeverity, string> = {
  error: 'bg-danger-bg text-danger border-t-danger',
  warning: 'bg-warning-bg text-warning border-t-warning-solid',
};

export const classForSeverity = (
  map: Record<FieldMessageSeverity, string>,
  severity: FieldMessageSeverity | undefined,
  fallback = '',
): string => (severity ? map[severity] : fallback);

export const toFieldMessages = (errors: ValidationError[]): FieldMessage[] =>
  errors.map((error) => ({ ...error, severity: 'error' as const }));

export const resolveWorstSeverity = (
  messages: FieldMessage[],
): FieldMessageSeverity | undefined => {
  if (messages.some(({ severity }) => severity === 'error')) return 'error';
  if (messages.some(({ severity }) => severity === 'warning')) return 'warning';
  return undefined;
};

export const byAscendingLine = (a: FieldMessage, b: FieldMessage): number => {
  if (a.line === undefined) return b.line === undefined ? 0 : 1;
  if (b.line === undefined) return -1;
  return a.line - b.line;
};

export const requestsDiffView = (
  focusRequest: FocusRequest | null,
  fieldName: string,
): boolean =>
  focusRequest?.openDiff === true && focusRequest.fieldKey === fieldName;

export const resolveRevealLine = (
  focusRequest: FocusRequest | null,
  fieldName: string,
): number | undefined => {
  if (focusRequest?.fieldKey !== fieldName) return undefined;
  return focusRequest.revealLine;
};

interface ChooseCommittedValueInput {
  lastCommittedValue: string | null;
  liveValue: string | undefined;
  value: string;
}

export const chooseCommittedValue = ({
  lastCommittedValue,
  liveValue,
  value,
}: ChooseCommittedValueInput): string =>
  value === lastCommittedValue ? (liveValue ?? value) : value;

interface ResolveInitialFieldViewInput {
  diffable: boolean;
  draft: Widget;
  fieldKey: keyof Widget;
  fieldName: string;
  focusRequest: FocusRequest | null;
  pristine: Widget | null;
}

export const resolveInitialFieldView = ({
  diffable,
  draft,
  fieldKey,
  fieldName,
  focusRequest,
  pristine,
}: ResolveInitialFieldViewInput): FieldView => {
  if (!diffable) return 'edit';
  if (!requestsDiffView(focusRequest, fieldName)) return 'edit';

  const hasChanged = pristine ? pristine[fieldKey] !== draft[fieldKey] : false;
  return hasChanged ? 'diff' : 'edit';
};

interface BuildFrameClassNameInput {
  activeSeverity: FieldMessageSeverity | undefined;
  isFocused: boolean;
  isFullscreen: boolean;
  variant: InlineCodeEditorVariant;
}

export const buildFrameClassName = ({
  activeSeverity,
  isFocused,
  isFullscreen,
  variant,
}: BuildFrameClassNameInput): string => {
  const frameRadiusClass = isFullscreen ? 'rounded-none' : 'rounded-md';
  const frameBorderColorClass = classForSeverity(
    FRAME_BORDER_CLASSES,
    activeSeverity,
    'border-border',
  );
  const frameSizeClass = isFullscreen
    ? 'fixed inset-0 z-[1000] h-screen w-screen'
    : ({ embedded: 'h-[280px] flex-none', full: '' }[variant] ?? '');

  return [
    'flex flex-1 flex-col overflow-hidden border-2 min-h-0',
    frameRadiusClass,
    frameBorderColorClass,
    frameSizeClass,
    isFocused
      ? 'focus-highlight outline outline-2 outline-accent outline-offset-2'
      : '',
  ]
    .filter((className) => className !== '')
    .join(' ');
};
