import {
  useMemo,
  useState,
  type KeyboardEvent,
  type ReactElement,
} from 'react';
import { useNavigate } from 'react-router';

import { fetchInteractionsExport, isReadonly } from '@/lib/api';
import { downloadJsonFile } from '@/lib/download';
import { useInteractionEditorStore } from '@/stores/interactionEditorStore';
import { useInteractionStore } from '@/stores/interactionStore';
import { Button, IconButton, SearchInput } from '@/ui';
import { AddInteractionModal } from './AddInteractionModal';
import {
  groupInteractions,
  sortInteractionsForLibrary,
} from './interactionLibraryView';
import { selectInteraction } from './selectInteraction';

export interface InteractionLibraryProps {
  fetchExport?: () => Promise<unknown>;
  readonly?: boolean;
}

export const InteractionLibrary = ({
  fetchExport = fetchInteractionsExport,
  readonly = isReadonly,
}: InteractionLibraryProps = {}): ReactElement => {
  const navigate = useNavigate();
  const interactions = useInteractionStore((state) => state.interactions);
  const create = useInteractionStore((state) => state.create);

  const selectedName = useInteractionEditorStore((state) => state.selectedName);

  const [searchQuery, setSearchQuery] = useState('');
  const [collapsedGroups, setCollapsedGroups] = useState<
    Record<string, boolean>
  >({});
  const [isAddInteractionModalOpen, setIsAddInteractionModalOpen] =
    useState(false);

  const groupedInteractions = useMemo(
    () => groupInteractions(interactions, { searchQuery }),
    [interactions, searchQuery],
  );

  const existingNames = useMemo(
    () => new Set(interactions.map((interaction) => interaction.name)),
    [interactions],
  );

  const handleSearchKeyDown = (
    event: KeyboardEvent<HTMLInputElement>,
  ): void => {
    if (event.key !== 'Escape' || !searchQuery) return;

    event.stopPropagation();
    setSearchQuery('');
  };

  const toggleGroup = (group: string): void => {
    setCollapsedGroups((prev) => ({ ...prev, [group]: !prev[group] }));
  };

  const handleConfirmAddInteraction = async (name: string): Promise<void> => {
    setIsAddInteractionModalOpen(false);

    const interaction = await create(name);

    if (!interaction) return;

    selectInteraction(interaction.name, navigate);
  };

  const downloadInteractionsJson = async (): Promise<void> => {
    const data = await fetchExport();

    downloadJsonFile(data, 'interactions.json');
  };

  return (
    <div className="flex h-full flex-col text-text">
      <div className="flex flex-col gap-4 border-b border-border bg-surface p-5">
        <div className="relative w-full">
          <SearchInput
            autoComplete="off"
            className="pr-9"
            onChange={(event) => setSearchQuery(event.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder="Search interactions…"
            value={searchQuery}
          />
          {searchQuery && (
            <IconButton
              aria-label="Clear search"
              className="absolute right-1 top-1/2 -translate-y-1/2 text-lg leading-none"
              onClick={() => setSearchQuery('')}
              size="small"
            >
              ×
            </IconButton>
          )}
        </div>
        <div className="flex gap-4">
          <Button
            className="flex-1"
            disabled={readonly}
            onClick={() => setIsAddInteractionModalOpen(true)}
            variant="primary"
          >
            Add Interaction
          </Button>
          <Button
            className="flex-1"
            disabled={readonly}
            onClick={() => void downloadInteractionsJson()}
            variant="default"
          >
            Download JSON
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {groupedInteractions.length === 0 && searchQuery && (
          <div className="px-5 py-6 text-center text-base text-text-secondary">
            No interactions match &quot;{searchQuery}&quot;
          </div>
        )}

        {groupedInteractions.map(([group, groupInteractionList]) => (
          <div className="border-b border-border" key={group}>
            <div
              className="flex cursor-pointer items-center justify-between bg-surface-alt px-5 py-4 text-base font-semibold"
              onClick={() => toggleGroup(group)}
            >
              <span>{group}</span>
              <span
                className={`text-xs text-text-secondary transition-transform duration-150 ${
                  collapsedGroups[group] ? '' : 'rotate-180'
                }`}
              >
                ▼
              </span>
            </div>

            {!collapsedGroups[group] && (
              <div className="bg-surface">
                {sortInteractionsForLibrary(groupInteractionList).map(
                  (interaction) => (
                    <div
                      className={`flex cursor-pointer items-start gap-4 border-b border-surface-sunken px-5 py-4 hover:bg-surface-alt ${
                        selectedName === interaction.name
                          ? 'border-l-[3px] border-l-accent bg-surface-sunken'
                          : ''
                      }`}
                      key={interaction.name}
                      onClick={() =>
                        selectInteraction(interaction.name, navigate)
                      }
                    >
                      <div className="min-w-0">
                        <div className="text-base font-medium">
                          {interaction.label || interaction.name}
                        </div>
                        <div className="line-clamp-2 text-xs text-text-secondary">
                          {interaction.description ||
                            'No description available'}
                        </div>
                      </div>
                    </div>
                  ),
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      <AddInteractionModal
        existingNames={existingNames}
        onClose={() => setIsAddInteractionModalOpen(false)}
        onConfirm={(name) => void handleConfirmAddInteraction(name)}
        open={isAddInteractionModalOpen}
      />
    </div>
  );
};
