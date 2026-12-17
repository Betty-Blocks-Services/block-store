import {
  useEffect,
  useState,
  type CSSProperties,
  type ReactElement,
} from 'react';
import { useNavigate } from 'react-router';

import { PreviewResizeHandle } from './PreviewResizeHandle';
import { UnsavedChangesModal } from './UnsavedChangesModal';
import { useBeforeUnloadGuard } from './useBeforeUnloadGuard';
import { useComponentRouteSelection } from './useComponentRouteSelection';
import { useComponentTabRouteSync } from './useComponentTabRouteSync';
import { useLegacyHashRedirect } from './useLegacyHashRedirect';
import { useRouteNavigationGuard } from './useRouteNavigationGuard';
import { EditorPane, useChangeReview } from '@/features/editor';
import { Library } from '@/features/library';
import { CommandPalette, useCommandPaletteShortcut } from '@/features/palette';
import { PreviewPane } from '@/features/previewPane';
import { AppHeader } from '@/features/shell';
import { useEditorStore } from '@/stores/editorStore';
import { useEditorUiStore } from '@/stores/editorUiStore';
import { useUiStore } from '@/stores/uiStore';
import { useWidgetStore } from '@/stores/widgetStore';
import { Button } from '@/ui';

interface AppBodyStyle extends CSSProperties {
  '--preview-pane-width': string;
}

const RAIL_GRID_CLASSES: Record<'collapsed' | 'expanded', string> = {
  collapsed: 'grid-cols-[0_1fr_var(--preview-pane-width,_380px)]',
  expanded: 'grid-cols-[280px_1fr_var(--preview-pane-width,_380px)]',
};

export const ComponentEditorPage = (): ReactElement => {
  const [isRailCollapsed, setIsRailCollapsed] = useState(false);

  const navigate = useNavigate();

  const dirty = useEditorStore((state) => state.dirty);
  const selectedName = useEditorStore((state) => state.selectedName);
  const load = useWidgetStore((state) => state.load);
  const setRightPaneView = useEditorUiStore((state) => state.setRightPaneView);
  const previewPaneWidth = useUiStore((state) => state.previewPaneWidth);

  const changeReview = useChangeReview();

  useBeforeUnloadGuard();
  useRouteNavigationGuard();
  useCommandPaletteShortcut();
  useLegacyHashRedirect();
  useComponentRouteSelection();
  useComponentTabRouteSync();

  useEffect(() => {
    void load();
  }, [load]);

  const appBodyStyle: AppBodyStyle = {
    '--preview-pane-width': `${previewPaneWidth}px`,
  };

  return (
    <div className="grid h-screen w-screen grid-rows-[auto_1fr]">
      <AppHeader
        actions={
          <>
            {dirty && (
              <span className="rounded-full bg-danger-bg px-4 py-1 text-sm font-semibold text-danger">
                Unsaved
              </span>
            )}
            {selectedName && dirty && (
              <Button
                onClick={() => setRightPaneView('changes')}
                size="small"
                variant="primary"
              >
                Review changes
              </Button>
            )}
            <Button
              onClick={() => void navigate('/wcag-report')}
              size="small"
              variant="brand"
            >
              WCAG report
            </Button>
          </>
        }
        isRailCollapsed={isRailCollapsed}
        onToggleRail={() => setIsRailCollapsed((prev) => !prev)}
      />
      <div
        className={`grid overflow-hidden transition-[grid-template-columns] duration-150 ease-[ease] [.is-resizing-preview-pane_&]:transition-none ${RAIL_GRID_CLASSES[isRailCollapsed ? 'collapsed' : 'expanded']}`}
        style={appBodyStyle}
      >
        <aside className="overflow-hidden border-r border-border bg-surface-alt">
          <Library />
        </aside>
        <main className="min-w-0 overflow-auto bg-surface-sunken">
          <EditorPane changeReview={changeReview} />
        </main>
        <aside className="flex overflow-y-auto border-l border-border bg-surface">
          <PreviewResizeHandle />
          <div className="min-w-0 flex-1">
            <PreviewPane changeReview={changeReview} />
          </div>
        </aside>
      </div>
      <UnsavedChangesModal />
      <CommandPalette />
    </div>
  );
};
