import { memo, useEffect, type ReactElement } from 'react';
import { useNavigate } from 'react-router';

import type { EditorTab } from '@/lib/changes';
import { useEditorStore } from '@/stores/editorStore';
import { useEditorUiStore } from '@/stores/editorUiStore';
import { Tabs, type TabItem } from '@/ui';
import { computeTabSeverity, getChangedTabs } from './changes/severity';
import type { ChangeReviewState } from './changes/useChangeReview';
import { CodeTab } from './CodeTab';
import { DataTab } from './data/DataTab';
import { ExampleTab } from './ExampleTab';
import { MetadataTab } from './MetadataTab';
import { navigateToTab } from './navigateToTab';
import { OptionsTab } from './options/OptionsTab';
import { PrefabTab } from './PrefabTab';
import './validation';

const TAB_ITEMS: TabItem<EditorTab>[] = [
  { id: 'metadata', label: 'Metadata' },
  { id: 'code', label: 'Code' },
  { id: 'options', label: 'Options' },
  { id: 'data', label: 'Data' },
  { id: 'prefab', label: 'Prefab' },
  { id: 'example', label: 'Example' },
];

export interface EditorPaneProps {
  changeReview: ChangeReviewState;
}

const EditorPaneComponent = ({
  changeReview,
}: EditorPaneProps): ReactElement => {
  const navigate = useNavigate();
  const draft = useEditorStore((state) => state.draft);

  const activeTab = useEditorUiStore((state) => state.activeTab);
  const codeSubTab = useEditorUiStore((state) => state.codeSubTab);
  const setActiveTab = useEditorUiStore((state) => state.setActiveTab);
  const clearFocusRequest = useEditorUiStore(
    (state) => state.clearFocusRequest,
  );

  const tabSeverity = computeTabSeverity({
    changedTabs: getChangedTabs(changeReview.groups),
    issues: changeReview.issues,
  });

  const handleSelectTab = (tab: EditorTab): void => {
    clearFocusRequest();
    setActiveTab(tab);
    navigateToTab(
      { codeSubTab: tab === 'code' ? codeSubTab : undefined, tab },
      navigate,
    );
  };

  useEffect(() => {
    clearFocusRequest();
  }, [clearFocusRequest, draft?.name]);

  if (!draft) {
    return (
      <div className="flex h-full items-center justify-center text-xl font-medium text-text-secondary">
        Select a component to edit
      </div>
    );
  }

  const tabItems: TabItem<EditorTab>[] = TAB_ITEMS.map((item) => {
    const severity = tabSeverity[item.id];
    return { ...item, severity: severity === 'none' ? undefined : severity };
  });

  const panelVisibility = (tab: EditorTab): string =>
    activeTab === tab ? 'contents' : 'hidden';

  return (
    <div className="flex h-full min-w-[650px] flex-col overflow-hidden">
      <Tabs<EditorTab>
        activeId={activeTab}
        items={tabItems}
        onSelect={handleSelectTab}
      />
      <div className="flex-1 overflow-auto">
        <div className={panelVisibility('code')} data-testid="tab-panel-code">
          <CodeTab
            draft={draft}
            isVisible={activeTab === 'code'}
            issues={changeReview.issues}
            key={draft.name}
          />
        </div>
        <div
          className={panelVisibility('metadata')}
          data-testid="tab-panel-metadata"
        >
          <MetadataTab
            draft={draft}
            isVisible={activeTab === 'metadata'}
            key={draft.name}
          />
        </div>
        <div className={panelVisibility('data')} data-testid="tab-panel-data">
          <DataTab draft={draft} key={draft.name} />
        </div>
        <div
          className={panelVisibility('prefab')}
          data-testid="tab-panel-prefab"
        >
          <PrefabTab
            draft={draft}
            isVisible={activeTab === 'prefab'}
            key={draft.name}
          />
        </div>
        <div
          className={panelVisibility('example')}
          data-testid="tab-panel-example"
        >
          <ExampleTab
            draft={draft}
            isVisible={activeTab === 'example'}
            key={draft.name}
          />
        </div>
        <div
          className={panelVisibility('options')}
          data-testid="tab-panel-options"
        >
          <OptionsTab
            draft={draft}
            isVisible={activeTab === 'options'}
            key={draft.name}
          />
        </div>
      </div>
    </div>
  );
};

export const EditorPane = memo(EditorPaneComponent);
