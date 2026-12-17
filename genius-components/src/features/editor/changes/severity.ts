import type { ChangeGroup, EditorTab } from '@/lib/changes';
import type { Widget } from '@/shared';
import type { ValidationIssue } from './computeValidationSummary';

export type IndicatorSeverity = 'error' | 'warning' | 'changed' | 'none';

interface ResolveSeverityArgs {
  hasChanged: boolean;
  hasError: boolean;
  hasWarning: boolean;
}

const resolveSeverity = ({
  hasChanged,
  hasError,
  hasWarning,
}: ResolveSeverityArgs): IndicatorSeverity => {
  if (hasError) return 'error';
  if (hasWarning) return 'warning';
  if (hasChanged) return 'changed';
  return 'none';
};

const hasIssueKind = (
  issues: ValidationIssue[],
  kind: ValidationIssue['kind'],
  tab: EditorTab,
): boolean =>
  issues.some((issue) => issue.kind === kind && issue.location.tab === tab);

interface TabSeverityArgs {
  changedTabs: EditorTab[];
  issues: ValidationIssue[];
}

export const computeTabSeverity = ({
  changedTabs,
  issues,
}: TabSeverityArgs): Record<EditorTab, IndicatorSeverity> => {
  const severityForTab = (tab: EditorTab): IndicatorSeverity =>
    resolveSeverity({
      hasChanged: changedTabs.includes(tab),
      hasError: hasIssueKind(issues, 'error', tab),
      hasWarning: hasIssueKind(issues, 'warning', tab),
    });

  return {
    code: severityForTab('code'),
    data: severityForTab('data'),
    example: severityForTab('example'),
    metadata: severityForTab('metadata'),
    options: severityForTab('options'),
    prefab: severityForTab('prefab'),
  };
};

export const getChangedTabs = (groups: ChangeGroup[]): EditorTab[] =>
  groups.filter((group) => group.count > 0).map((group) => group.tab);

interface FieldSeverityArgs {
  fieldKey: keyof Widget;
  hasChanged: boolean;
  issues: ValidationIssue[];
}

export const computeFieldSeverity = ({
  fieldKey,
  hasChanged,
  issues,
}: FieldSeverityArgs): IndicatorSeverity =>
  resolveSeverity({
    hasChanged,
    hasError: issues.some(
      (issue) => issue.kind === 'error' && issue.location.fieldKey === fieldKey,
    ),
    hasWarning: issues.some(
      (issue) =>
        issue.kind === 'warning' && issue.location.fieldKey === fieldKey,
    ),
  });
