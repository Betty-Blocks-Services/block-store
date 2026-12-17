import type { ChangeTreeIssue, EditorTab } from '@/lib/changes';
import type { DependencySpec } from '@/lib/dependencies';
import { parseJsonArray } from '@/lib/json/parseJson';
import { validate } from '@/lib/validation';
import type { DependencyStatusEntry } from '@/stores/dependencyStatusStore';
import type { Widget } from '@/shared';
import { getOptionUsageNotes } from '../validation';

export interface ValidationIssue extends ChangeTreeIssue {
  id: string;
  message: string;
}

const VALIDATED_FIELDS: { fieldKey: keyof Widget; tab: EditorTab }[] = [
  { fieldKey: 'jsx', tab: 'code' },
  { fieldKey: 'jss', tab: 'code' },
  { fieldKey: 'metadata', tab: 'metadata' },
  { fieldKey: 'params', tab: 'options' },
  { fieldKey: 'optionsCategories', tab: 'options' },
  { fieldKey: 'triggers', tab: 'data' },
  { fieldKey: 'dependencies', tab: 'code' },
  { fieldKey: 'pagevariables', tab: 'data' },
  { fieldKey: 'example', tab: 'example' },
  { fieldKey: 'prefab', tab: 'prefab' },
];

const extractQuotedName = (message: string): string | undefined =>
  message.match(/"([^"]+)"/)?.[1];

const buildErrorIssues = (draft: Widget): ValidationIssue[] =>
  VALIDATED_FIELDS.flatMap(({ fieldKey, tab }) =>
    validate(fieldKey, draft[fieldKey], { widget: draft }).errors.map(
      (error, index) => ({
        id: `error:${fieldKey}:${index}`,
        kind: 'error' as const,
        location: { fieldKey, tab },
        message:
          error.line !== undefined
            ? `${error.message} (line ${error.line})`
            : error.message,
      }),
    ),
  );

const buildWarningIssues = (draft: Widget): ValidationIssue[] =>
  getOptionUsageNotes(draft).map((message, index) => {
    const optionName = extractQuotedName(message);

    return {
      id: `warning:${index}`,
      kind: 'warning' as const,
      location: optionName
        ? { fieldKey: 'params', subKey: optionName, tab: 'options' as const }
        : { fieldKey: 'metadata', tab: 'metadata' as const },
      message,
    };
  });

export interface DependencyFailure {
  message: string;
  packageSpec: string;
}

export const collectDependencyFailures = (
  statuses: Record<string, DependencyStatusEntry>,
): DependencyFailure[] =>
  Object.entries(statuses)
    .filter(([, entry]) => entry.status === 'failed')
    .map(([packageSpec, entry]) => ({
      message: entry.message ?? `Failed to load ${packageSpec}`,
      packageSpec,
    }));

const buildDependencyFailureIssues = (
  draft: Widget,
  dependencyFailures: DependencyFailure[],
): ValidationIssue[] => {
  const currentPackageSpecs = new Set(
    (parseJsonArray<DependencySpec>(draft.dependencies) ?? []).map(
      (dependency) => dependency.package,
    ),
  );

  return dependencyFailures
    .filter((failure) => currentPackageSpecs.has(failure.packageSpec))
    .map((failure) => ({
      id: `dependency-failure:${failure.packageSpec}`,
      kind: 'error' as const,
      location: {
        fieldKey: 'dependencies',
        subKey: failure.packageSpec,
        tab: 'code' as const,
      },
      message: failure.message,
    }));
};

export const computeValidationSummary = (
  draft: Widget,
  dependencyFailures: DependencyFailure[] = [],
): ValidationIssue[] => [
  ...buildErrorIssues(draft),
  ...buildWarningIssues(draft),
  ...buildDependencyFailureIssues(draft, dependencyFailures),
];
