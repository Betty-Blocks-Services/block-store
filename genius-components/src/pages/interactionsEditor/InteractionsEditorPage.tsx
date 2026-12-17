import { useEffect, useMemo, useState, type ReactElement } from 'react';

import {
  computeInteractionChangeTree,
  InteractionChangesPanel,
  InteractionEditor,
  InteractionLibrary,
} from '@/features/interactions';
import { AppHeader } from '@/features/shell';
import { useInteractionEditorStore } from '@/stores/interactionEditorStore';
import { useInteractionEditorUiStore } from '@/stores/interactionEditorUiStore';
import { useInteractionStore } from '@/stores/interactionStore';
import { Button } from '@/ui';
import { InteractionUnsavedChangesModal } from './InteractionUnsavedChangesModal';
import { useInteractionBeforeUnloadGuard } from './useInteractionBeforeUnloadGuard';
import { useInteractionRouteNavigationGuard } from './useInteractionRouteNavigationGuard';
import { useInteractionRouteSelection } from './useInteractionRouteSelection';
import { useInteractionTabRouteSync } from './useInteractionTabRouteSync';

type RailState = 'collapsed' | 'expanded';

const RAIL_GRID_CLASSES: Record<RailState, string> = {
  collapsed: 'grid-cols-[0_1fr]',
  expanded: 'grid-cols-[280px_1fr]',
};

const RAIL_GRID_CLASSES_WITH_PANEL: Record<RailState, string> = {
  collapsed: 'grid-cols-[0_1fr_380px]',
  expanded: 'grid-cols-[280px_1fr_380px]',
};

export const InteractionsEditorPage = (): ReactElement => {
  const [isRailCollapsed, setIsRailCollapsed] = useState(false);

  const dirty = useInteractionEditorStore((state) => state.dirty);
  const draft = useInteractionEditorStore((state) => state.draft);
  const pristine = useInteractionEditorStore((state) => state.pristine);
  const selectedName = useInteractionEditorStore((state) => state.selectedName);
  const load = useInteractionStore((state) => state.load);
  const isChangesPanelOpen = useInteractionEditorUiStore(
    (state) => state.isChangesPanelOpen,
  );
  const openChangesPanel = useInteractionEditorUiStore(
    (state) => state.openChangesPanel,
  );
  const closeChangesPanel = useInteractionEditorUiStore(
    (state) => state.closeChangesPanel,
  );

  useInteractionBeforeUnloadGuard();
  useInteractionRouteNavigationGuard();
  useInteractionRouteSelection();
  useInteractionTabRouteSync();

  const changeTree = useMemo(
    () => computeInteractionChangeTree(pristine, draft),
    [draft, pristine],
  );

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    closeChangesPanel();
  }, [closeChangesPanel, selectedName]);

  const railState: RailState = isRailCollapsed ? 'collapsed' : 'expanded';
  const gridClasses = isChangesPanelOpen
    ? RAIL_GRID_CLASSES_WITH_PANEL[railState]
    : RAIL_GRID_CLASSES[railState];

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
              <Button onClick={openChangesPanel} size="small" variant="primary">
                Review changes
                <span className="rounded-full bg-focus-highlight-bg px-3 py-1 text-xs font-bold text-accent">
                  {changeTree.count}
                </span>
              </Button>
            )}
          </>
        }
        isRailCollapsed={isRailCollapsed}
        onToggleRail={() => setIsRailCollapsed((prev) => !prev)}
      />
      <div
        className={`grid overflow-hidden transition-[grid-template-columns] duration-150 ease-[ease] ${gridClasses}`}
      >
        <aside className="overflow-hidden border-r border-border bg-surface-alt">
          <InteractionLibrary />
        </aside>
        <main className="min-w-0 overflow-auto bg-surface-sunken">
          <InteractionEditor changeTree={changeTree} draft={draft} />
        </main>
        {isChangesPanelOpen && (
          <aside className="overflow-hidden border-l border-border bg-surface">
            <InteractionChangesPanel
              changeTree={changeTree}
              onClose={closeChangesPanel}
            />
          </aside>
        )}
      </div>
      <InteractionUnsavedChangesModal />
    </div>
  );
};
