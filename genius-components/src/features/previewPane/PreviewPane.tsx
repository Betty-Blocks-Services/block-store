import { memo, useMemo, type ReactElement } from 'react';

import { ChangesPanel, type ChangeReviewState } from '@/features/editor';
import {
  PlaygroundPanel,
  resolvePageVariableDefaults,
  usePlaygroundPopout,
} from '@/features/playground';
import { WcagPanel } from '@/features/wcag';
import { useEditorStore } from '@/stores/editorStore';
import {
  selectPreviewSource,
  useEditorUiStore,
  type RightPaneView,
} from '@/stores/editorUiStore';
import { useWidgetStore } from '@/stores/widgetStore';
import {
  IconButton,
  OpenInNewIcon,
  SegmentedControl,
  Tooltip,
  type SegmentedControlOption,
} from '@/ui';
import { useDebouncedDraft } from './useDebouncedDraft';

export interface PreviewPaneProps {
  changeReview: ChangeReviewState;
}

const PreviewPaneComponent = ({
  changeReview,
}: PreviewPaneProps): ReactElement => {
  const widgets = useWidgetStore((state) => state.widgets);
  const draft = useEditorStore((state) => state.draft);
  const rightPaneView = useEditorUiStore((state) => state.rightPaneView);
  const setRightPaneView = useEditorUiStore((state) => state.setRightPaneView);
  const previewSource = useEditorUiStore(selectPreviewSource);
  const setPreviewSource = useEditorUiStore((state) => state.setPreviewSource);

  const previewDraft = useDebouncedDraft(draft);

  const previewWidgets = useMemo(
    () =>
      previewDraft
        ? widgets.map((widget) =>
            widget.name === previewDraft.name ? previewDraft : widget,
          )
        : widgets,
    [previewDraft, widgets],
  );

  const pageVariableDefaults = useMemo(
    () => resolvePageVariableDefaults(draft),
    [draft],
  );

  const { closePopout, openPopout, popoutMode } = usePlaygroundPopout({
    pageVariableDefaults,
    previewDraft,
    previewSource,
    previewWidgets,
  });

  if (!previewDraft || !draft) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-center text-base text-text-secondary">
        Select a component to see a live preview
      </div>
    );
  }

  const isPoppedOut = popoutMode !== null;

  const handleOpenPopout = (): void => {
    if (openPopout()) {
      setRightPaneView('changes');
    }
  };

  const handleSelectPlaygroundTab = (): void => {
    if (isPoppedOut) {
      closePopout();
    }
    setRightPaneView('playground');
  };

  const popoutButton = (
    <Tooltip
      placement="top-end"
      title="Pop out playground — carries the selected source"
    >
      <IconButton
        aria-label="Pop out playground"
        onClick={handleOpenPopout}
        size="small"
      >
        <OpenInNewIcon className="h-5 w-5" />
      </IconButton>
    </Tooltip>
  );

  const isChangesView = rightPaneView === 'changes';
  const isPlaygroundView = rightPaneView === 'playground';
  const isWcagView = rightPaneView === 'wcag';

  const handleSelectRightPaneView = (view: RightPaneView): void => {
    if (view === 'playground') {
      handleSelectPlaygroundTab();
      return;
    }
    setRightPaneView(view);
  };

  const rightPaneViewOptions: SegmentedControlOption<RightPaneView>[] = [
    {
      label: (
        <>
          Playground
          {isPoppedOut && (
            <span className="rounded-full bg-focus-highlight-bg px-3 py-1 text-xs font-bold text-accent">
              popped out
            </span>
          )}
        </>
      ),
      value: 'playground',
    },
    {
      label: (
        <>
          Changes
          {changeReview.count > 0 && (
            <span className="rounded-full bg-surface-sunken px-3 py-1 text-xs font-bold text-text-secondary [.segmented-control-tab[aria-selected=true]_&]:bg-info-bg [.segmented-control-tab[aria-selected=true]_&]:text-info-text">
              {changeReview.count}
            </span>
          )}
        </>
      ),
      value: 'changes',
    },
    {
      label: 'WCAG',
      value: 'wcag',
    },
  ];

  return (
    <div className="flex h-full flex-col">
      <SegmentedControl
        onChange={handleSelectRightPaneView}
        options={rightPaneViewOptions}
        value={rightPaneView}
        variant="bar"
      />

      <div
        className={`flex min-h-0 flex-1 flex-col ${isChangesView ? '' : 'hidden'}`}
      >
        <ChangesPanel {...changeReview} />
      </div>

      <div
        className={`flex min-h-0 flex-1 flex-col ${isPlaygroundView ? '' : 'hidden'}`}
      >
        <div className="flex flex-none items-center justify-end border-b border-border bg-surface px-4 py-2">
          {!isPoppedOut && popoutButton}
        </div>
        <div className="flex min-h-0 flex-1 flex-col">
          <PlaygroundPanel
            draft={draft}
            isVisible={isPlaygroundView && !isPoppedOut}
            onSelectSource={setPreviewSource}
            pageVariableDefaults={pageVariableDefaults}
            previewDraft={previewDraft}
            previewWidgets={previewWidgets}
            source={previewSource}
          />
        </div>
      </div>

      <div
        className={`flex min-h-0 flex-1 flex-col ${isWcagView ? '' : 'hidden'}`}
      >
        <WcagPanel
          isVisible={isWcagView}
          pageVariableDefaults={pageVariableDefaults}
          previewDraft={previewDraft}
          previewWidgets={previewWidgets}
        />
      </div>
    </div>
  );
};

export const PreviewPane = memo(PreviewPaneComponent);
