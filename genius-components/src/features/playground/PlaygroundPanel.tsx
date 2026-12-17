import type { ReactElement } from 'react';

import { DraftExamplePreview } from '@/features/editor';
import { Preview } from '@/lib/render';
import { usePlaygroundStore } from '@/stores/playgroundStore';
import type { PreviewSource } from '@/stores/editorUiStore';
import type { Widget } from '@/shared';
import { EnvModeSwitch } from './EnvModeSwitch';
import { PageVariableSeedForm } from './PageVariableSeedForm';
import { PlaygroundControlsPanel } from './PlaygroundControlsPanel';
import { PrefabPageVariablesNote, RenderOnlyNotice } from './PreviewSourceMeta';
import { PreviewSourceSelector } from './PreviewSourceSelector';

export const PLAYGROUND_PANEL_CLASSNAME =
  'flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-6';

export const PLAYGROUND_PANEL_TOOLBAR_CLASSNAME =
  'flex items-center justify-between';

export interface PlaygroundPanelProps {
  draft: Widget;
  isVisible: boolean;
  onSelectSource: (source: PreviewSource) => void;
  pageVariableDefaults: Record<string, unknown>;
  previewDraft: Widget;
  previewWidgets: Widget[];
  source: PreviewSource;
}

export const PlaygroundPanel = ({
  draft,
  isVisible,
  onSelectSource,
  pageVariableDefaults,
  previewDraft,
  previewWidgets,
  source,
}: PlaygroundPanelProps): ReactElement => {
  const envMode = usePlaygroundStore((state) => state.envMode);
  const setEnvMode = usePlaygroundStore((state) => state.setEnvMode);
  const pageVariableValues = usePlaygroundStore(
    (state) => state.pageVariableValues,
  );
  const testOptions = usePlaygroundStore((state) => state.testOptions);

  return (
    <div className={PLAYGROUND_PANEL_CLASSNAME}>
      <PreviewSourceSelector
        onSelect={onSelectSource}
        source={source}
        widgetType={draft.type}
      />

      <div className="flex flex-none flex-col gap-4">
        <div className="relative h-[360px] overflow-auto rounded-sm border border-border bg-surface [contain:layout_paint]">
          {isVisible &&
            (source === 'widget' ? (
              <Preview
                example={previewDraft.example ?? ''}
                mode={envMode}
                pageVariables={{
                  ...pageVariableDefaults,
                  ...pageVariableValues,
                }}
                testOptions={testOptions}
                widgetName={previewDraft.name}
                widgets={previewWidgets}
              />
            ) : (
              <DraftExamplePreview
                code={
                  (source === 'prefab'
                    ? previewDraft.prefab
                    : previewDraft.example) ?? ''
                }
                draft={previewDraft}
              />
            ))}
        </div>
        {source === 'prefab' && <PrefabPageVariablesNote />}
      </div>

      {source === 'widget' ? (
        <>
          <div className={PLAYGROUND_PANEL_TOOLBAR_CLASSNAME}>
            <EnvModeSwitch envMode={envMode} onChange={setEnvMode} />
          </div>
          <PlaygroundControlsPanel draft={draft} />
          <PageVariableSeedForm draft={draft} />
        </>
      ) : (
        <RenderOnlyNotice source={source} />
      )}
    </div>
  );
};
