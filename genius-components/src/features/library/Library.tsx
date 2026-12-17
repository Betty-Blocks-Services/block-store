import {
  useMemo,
  useState,
  type KeyboardEvent,
  type ReactElement,
} from 'react';
import { useNavigate } from 'react-router';

import {
  fetchInteractionsExport as fetchInteractionsExportDefault,
  fetchPrefabsExport as fetchPrefabsExportDefault,
  fetchWidgetsExport,
  isReadonly,
} from '@/lib/api';
import { downloadJsonFile } from '@/lib/download';
import { useEditorStore } from '@/stores/editorStore';
import { useWidgetStore } from '@/stores/widgetStore';
import { Button, ChevronDownIcon, IconButton, icons, SearchInput } from '@/ui';
import { AddComponentModal } from './AddComponentModal';
import { selectWidget } from './selectWidget';
import {
  capitalize,
  groupWidgets,
  type WidgetTypeFilter,
} from './widgetLibraryView';

export interface LibraryProps {
  fetchExport?: () => Promise<unknown>;
  fetchInteractionsExport?: () => Promise<unknown>;
  fetchPrefabsExport?: () => Promise<unknown>;
  readonly?: boolean;
}

export const Library = ({
  fetchExport = fetchWidgetsExport,
  fetchInteractionsExport = fetchInteractionsExportDefault,
  fetchPrefabsExport = fetchPrefabsExportDefault,
  readonly = isReadonly,
}: LibraryProps = {}): ReactElement => {
  const navigate = useNavigate();
  const widgets = useWidgetStore((state) => state.widgets);
  const create = useWidgetStore((state) => state.create);

  const selectedName = useEditorStore((state) => state.selectedName);

  const [typeFilter, setTypeFilter] = useState<WidgetTypeFilter>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [collapsedCategories, setCollapsedCategories] = useState<
    Record<string, boolean>
  >({});
  const [isAddComponentModalOpen, setIsAddComponentModalOpen] = useState(false);

  const groupedWidgets = useMemo(
    () => groupWidgets(widgets, { searchQuery, typeFilter }),
    [searchQuery, typeFilter, widgets],
  );

  const handleSearchKeyDown = (
    event: KeyboardEvent<HTMLInputElement>,
  ): void => {
    if (event.key !== 'Escape' || !searchQuery) return;

    event.stopPropagation();
    setSearchQuery('');
  };

  const toggleCategory = (category: string): void => {
    setCollapsedCategories((prev) => ({
      ...prev,
      [category]: !prev[category],
    }));
  };

  const handleConfirmAddWidget = async (name: string): Promise<void> => {
    setIsAddComponentModalOpen(false);

    const widget = await create(capitalize(name));

    if (!widget) return;

    selectWidget(widget.name, navigate);
  };

  const downloadWidgetsJson = async (): Promise<void> => {
    const data = await fetchExport();

    downloadJsonFile(data, 'widgets.json');
  };

  const downloadPrefabsJson = async (): Promise<void> => {
    const data = await fetchPrefabsExport();

    downloadJsonFile(data, 'prefabs.json');
  };

  const downloadInteractionsJson = async (): Promise<void> => {
    const data = await fetchInteractionsExport();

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
            placeholder="Search components…"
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
        <div className="relative w-full">
          <select
            className="w-full appearance-none rounded-sm border border-border bg-surface py-3 pl-5 pr-8 text-base text-text outline-none transition-colors focus:border-accent"
            onChange={(event) =>
              setTypeFilter(event.target.value as WidgetTypeFilter)
            }
            value={typeFilter}
          >
            <option value="">All</option>
            <option value="widget">Widgets</option>
            <option value="component">Components</option>
          </select>
          <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
        </div>
        <div className="flex gap-4">
          <Button
            className="flex-1"
            disabled={readonly}
            onClick={() => setIsAddComponentModalOpen(true)}
            variant="primary"
          >
            Add Component
          </Button>
          <Button
            className="flex-1"
            disabled={readonly}
            onClick={() => void downloadWidgetsJson()}
            variant="default"
          >
            Download JSON
          </Button>
        </div>
        <div className="flex gap-4">
          <Button
            className="flex-1"
            disabled={readonly}
            onClick={() => void downloadPrefabsJson()}
            variant="default"
          >
            Download Prefabs
          </Button>
          <Button
            className="flex-1"
            disabled={readonly}
            onClick={() => void downloadInteractionsJson()}
            variant="default"
          >
            Download Interactions
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {groupedWidgets.length === 0 && searchQuery && (
          <div className="px-5 py-6 text-center text-base text-text-secondary">
            No components match &quot;{searchQuery}&quot;
          </div>
        )}

        {groupedWidgets.map(([category, categoryWidgets]) => (
          <div className="border-b border-border" key={category}>
            <div
              className="flex cursor-pointer items-center justify-between bg-surface-alt px-5 py-4 text-base font-semibold"
              onClick={() => toggleCategory(category)}
            >
              <span>{category}</span>
              <span
                className={`text-xs text-text-secondary transition-transform duration-150 ${
                  collapsedCategories[category] ? '' : 'rotate-180'
                }`}
              >
                ▼
              </span>
            </div>

            {!collapsedCategories[category] && (
              <div className="bg-surface">
                {[...categoryWidgets]
                  .sort((a, b) =>
                    (a.displayName ?? a.name).localeCompare(
                      b.displayName ?? b.name,
                    ),
                  )
                  .map((widget) => (
                    <div
                      className={`flex cursor-pointer items-start gap-4 border-b border-surface-sunken px-5 py-4 hover:bg-surface-alt ${
                        selectedName === widget.name
                          ? 'border-l-[3px] border-l-accent bg-surface-sunken'
                          : ''
                      }`}
                      key={widget.name}
                      onClick={() => selectWidget(widget.name, navigate)}
                    >
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center">
                        {widget.icon ? (
                          <img
                            alt=""
                            className="h-full w-full object-contain"
                            src={`/icons/${icons[widget.icon]}`}
                          />
                        ) : (
                          '📦'
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-base font-medium">
                          {widget.displayName ?? widget.name}
                        </div>
                        <div className="line-clamp-2 text-xs text-text-secondary">
                          {widget.description || 'No description available'}
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <AddComponentModal
        onClose={() => setIsAddComponentModalOpen(false)}
        onConfirm={(name) => void handleConfirmAddWidget(name)}
        open={isAddComponentModalOpen}
      />
    </div>
  );
};
