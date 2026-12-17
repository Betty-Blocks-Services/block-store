import type { ReactElement } from 'react';
import { useNavigate } from 'react-router';

import { isReadonly } from '@/lib/api';
import { useInteractionEditorStore } from '@/stores/interactionEditorStore';
import {
  useInteractionEditorUiStore,
  type InteractionTab,
} from '@/stores/interactionEditorUiStore';
import { InlineEditable, LockIcon, Tabs, type TabItem } from '@/ui';
import type { Interaction } from '@/shared';
import { computeInteractionTabSeverity } from './changes/interactionTabSeverity';
import type { InteractionChangeTree } from './changes/types';
import { InteractionArgumentsEditor } from './InteractionArgumentsEditor';
import { InteractionFunctionEditor } from './InteractionFunctionEditor';
import {
  formatInteractionIndex,
  parseInteractionIndex,
} from './interactionIndexField';
import type { InteractionUpdater } from './interactionModel';
import { InteractionOptionsEditor } from './InteractionOptionsEditor';
import { navigateToInteractionTab } from './navigateToInteractionTab';

const TAB_ITEMS: TabItem<InteractionTab>[] = [
  { id: 'details', label: 'Details' },
  { id: 'function', label: 'Function' },
  { id: 'options', label: 'Options' },
  { id: 'arguments', label: 'Arguments' },
];

export interface InteractionEditorProps {
  changeTree: InteractionChangeTree;
  draft: Interaction | null;
}

export const InteractionEditor = ({
  changeTree,
  draft,
}: InteractionEditorProps): ReactElement => {
  const navigate = useNavigate();

  const selectedName = useInteractionEditorStore((state) => state.selectedName);
  const pristine = useInteractionEditorStore((state) => state.pristine);
  const setDraft = useInteractionEditorStore((state) => state.setDraft);
  const setDraftField = useInteractionEditorStore(
    (state) => state.setDraftField,
  );

  const activeTab = useInteractionEditorUiStore((state) => state.activeTab);
  const setActiveTab = useInteractionEditorUiStore(
    (state) => state.setActiveTab,
  );

  if (!draft) {
    return (
      <div className="flex h-full items-center justify-center p-8 text-base text-text-secondary">
        Select an interaction to edit it, or add a new one.
      </div>
    );
  }

  const applyOptionsChange = (apply: InteractionUpdater): void => {
    const freshDraft = useInteractionEditorStore.getState().draft;
    if (!freshDraft) return;

    setDraft(apply(freshDraft));
  };

  const tabSeverity = computeInteractionTabSeverity(changeTree);

  const tabItems: TabItem<InteractionTab>[] = TAB_ITEMS.map((item) => ({
    ...item,
    severity: tabSeverity[item.id],
  }));

  const handleSelectTab = (tab: InteractionTab): void => {
    setActiveTab(tab);
    navigateToInteractionTab(tab, navigate);
  };

  const panelVisibility = (tab: InteractionTab): string =>
    activeTab === tab ? 'contents' : 'hidden';

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <Tabs<InteractionTab>
        activeId={activeTab}
        items={tabItems}
        onSelect={handleSelectTab}
      />
      <div className="flex-1 overflow-auto">
        <div className={panelVisibility('details')}>
          <div className="flex flex-col gap-7 px-8 py-7 text-text max-[800px]:px-6 max-[800px]:py-6">
            <div className="grid grid-cols-2 gap-5 rounded-md border border-border bg-surface-alt p-6 max-[800px]:grid-cols-1">
              <div className="flex min-w-0 flex-col gap-2">
                <label className="text-base font-medium text-text-secondary">
                  Name
                </label>
                <code className="flex min-h-[calc(1.4*1em+var(--space-4)*2)] w-full min-w-0 items-center gap-3 overflow-hidden rounded-sm border border-dashed border-border bg-surface-sunken px-5 py-4 font-mono text-base leading-[1.4] text-text-secondary">
                  <LockIcon className="h-[13px] w-[13px] flex-none opacity-80" />
                  <b className="overflow-hidden text-ellipsis whitespace-nowrap font-semibold text-text">
                    {draft.name}
                  </b>
                </code>
              </div>
              <InlineEditable
                label="Label"
                setValue={(label) => setDraftField('label', label)}
                value={draft.label}
              />
              <InlineEditable
                label="Index"
                setValue={(raw) =>
                  setDraftField(
                    'index',
                    parseInteractionIndex(raw, draft.index),
                  )
                }
                value={formatInteractionIndex(draft.index)}
              />
              <div className="col-span-2 max-[800px]:col-span-1">
                <InlineEditable
                  label="Description"
                  multiline
                  setValue={(description) =>
                    setDraftField('description', description)
                  }
                  value={draft.description}
                />
              </div>
            </div>
          </div>
        </div>

        <div className={panelVisibility('function')}>
          <div className="flex h-full flex-col gap-7 px-8 py-7">
            <InteractionFunctionEditor
              isVisible={activeTab === 'function'}
              key={selectedName}
              onChange={(value) => setDraftField('function', value)}
              pristineValue={pristine?.function ?? ''}
              readonly={isReadonly}
              value={draft.function}
            />
          </div>
        </div>

        <div className={panelVisibility('options')}>
          <div className="px-8 py-7">
            <InteractionOptionsEditor
              interaction={draft}
              onChange={applyOptionsChange}
            />
          </div>
        </div>

        <div className={panelVisibility('arguments')}>
          <div className="px-8 py-7">
            <InteractionArgumentsEditor
              interaction={draft}
              key={selectedName}
              onChange={setDraft}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
