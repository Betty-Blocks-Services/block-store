import { useEffect, useRef, type ReactElement } from 'react';
import { useNavigate } from 'react-router';

import {
  getWidgetFormatter,
  type WidgetFormatter,
  type WidgetFormatterKey,
} from '@/lib/formatter';
import { useEditorStore } from '@/stores/editorStore';
import { useEditorUiStore, type CodeSubTab } from '@/stores/editorUiStore';
import type { Widget } from '@/shared';
import { SegmentedControl, StatusDot, type SegmentedControlOption } from '@/ui';
import type { ValidationIssue } from './changes/computeValidationSummary';
import { computeFieldSeverity } from './changes/severity';
import {
  resolveActiveCodeField,
  resolveCodeSubTabForFocus,
} from './codeTabLogic';
import { CODE_FIELDS } from './fields';
import { InlineCodeEditor } from './InlineCodeEditor';
import { getJsxFormatter } from './jsxFormatter';
import { navigateToTab } from './navigateToTab';
import { PackagesEditor } from './packages/PackagesEditor';

const getFieldFormatter = (
  key: WidgetFormatterKey,
): WidgetFormatter | undefined =>
  key === 'jsx' ? getJsxFormatter() : getWidgetFormatter(key);

export interface CodeTabProps {
  draft: Widget;
  isVisible?: boolean;
  issues: ValidationIssue[];
}

export const CodeTab = ({
  draft,
  isVisible = true,
  issues,
}: CodeTabProps): ReactElement => {
  const navigate = useNavigate();
  const pristine = useEditorStore((state) => state.pristine);
  const focusRequest = useEditorUiStore((state) => state.focusRequest);

  const subTab = useEditorUiStore((state) => state.codeSubTab);
  const setCodeSubTab = useEditorUiStore((state) => state.setCodeSubTab);

  const lastCodeFieldRef = useRef<(typeof CODE_FIELDS)[number]['key']>(
    resolveActiveCodeField(subTab, 'jss'),
  );
  lastCodeFieldRef.current = resolveActiveCodeField(
    subTab,
    lastCodeFieldRef.current,
  );

  useEffect(() => {
    const nextSubTab = resolveCodeSubTabForFocus(focusRequest);
    if (nextSubTab) {
      setCodeSubTab(nextSubTab);
    }
  }, [focusRequest, setCodeSubTab]);

  const handleSubTabChange = (nextSubTab: CodeSubTab): void => {
    setCodeSubTab(nextSubTab);
    navigateToTab({ codeSubTab: nextSubTab, tab: 'code' }, navigate);
  };

  const hasFieldChanged = (key: 'jss' | 'jsx'): boolean =>
    pristine ? pristine[key] !== draft[key] : false;
  const dependenciesChanged = pristine
    ? pristine.dependencies !== draft.dependencies
    : false;

  const activeField = CODE_FIELDS.find(
    (field) => field.key === lastCodeFieldRef.current,
  );
  const packagesSeverity = computeFieldSeverity({
    fieldKey: 'dependencies',
    hasChanged: dependenciesChanged,
    issues,
  });

  const subTabOptions: SegmentedControlOption<CodeSubTab>[] = [
    ...CODE_FIELDS.map((field) => {
      const severity = computeFieldSeverity({
        fieldKey: field.key,
        hasChanged: hasFieldChanged(field.key),
        issues,
      });

      return {
        label: (
          <>
            {field.title}
            {severity !== 'none' && <StatusDot severity={severity} />}
          </>
        ),
        value: field.key,
      };
    }),
    {
      label: (
        <>
          Packages
          {packagesSeverity !== 'none' && (
            <StatusDot severity={packagesSeverity} />
          )}
        </>
      ),
      value: 'packages',
    },
  ];

  return (
    <div className="box-border flex h-full flex-col gap-6 px-8 py-7">
      <div className="flex flex-wrap items-center gap-5">
        <SegmentedControl
          monospace
          onChange={handleSubTabChange}
          options={subTabOptions}
          tone="surface"
          value={subTab}
        />
      </div>

      {activeField && (
        <div className={subTab === 'packages' ? 'hidden' : 'contents'}>
          <InlineCodeEditor
            draft={draft}
            fieldKey={activeField.key}
            formatBeforeSave={getFieldFormatter(activeField.key)}
            isVisible={isVisible && subTab !== 'packages'}
            language={activeField.language}
            title={activeField.title}
          />
        </div>
      )}

      <div className={subTab === 'packages' ? 'contents' : 'hidden'}>
        <PackagesEditor
          draft={draft}
          isVisible={isVisible && subTab === 'packages'}
        />
      </div>
    </div>
  );
};
