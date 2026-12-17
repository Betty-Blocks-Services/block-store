import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';

import { getWidgetFormatter } from '@/lib/formatter';
import {
  findOptionIdByOccurrence,
  getOptionName,
  normalize,
  reorderOptionInContainer,
  serialize,
  UNGROUPED_CONTAINER_ID,
  type NormalizedOptions,
  type OptionObject,
} from '@/lib/options/normalizedOptions';
import { KNOWN_OPTION_TYPES } from '@/lib/options/optionTypes';
import { validate } from '@/lib/validation';
import { useEditorStore } from '@/stores/editorStore';
import { useEditorUiStore } from '@/stores/editorUiStore';
import {
  SegmentedControl,
  ValidationErrors,
  type SegmentedControlOption,
} from '@/ui';
import type { Widget, WidgetOptionsCategory } from '@/shared';
import { InlineCodeEditor } from '../InlineCodeEditor';
import { getOptionUsageNotes } from '../validation';
import { AddOptionPopover } from './AddOptionPopover';
import { collapseKeyOf } from './optionFields';
import { OptionDetailForm } from './OptionDetailForm';
import {
  buildAddCategoryResult,
  buildCreateOptionResult,
  buildMoveToContainerResult,
  buildRemoveOptionResult,
  buildUpdateOptionResult,
  collectWarnedNames,
  extractQuotedName,
  makeUniqueName,
  parseCategories,
  resolveOptionsFocusTarget,
  resolvePendingFocusField,
  selectionOf,
  takenNames,
  type PendingFocusTarget,
  type Selection,
} from './optionsTabModel';
import { OptionsOutline } from './OptionsOutline';

type ViewMode = 'structured' | 'json';

const TOOLBAR_BUTTON_BASE =
  'cursor-pointer rounded-sm border border-border bg-surface px-5 py-3 text-text';

const ADD_OPTION_BUTTON =
  'cursor-pointer rounded-sm border border-accent bg-accent px-5 py-3 text-accent-contrast';

interface OptionsHandlers {
  createOption: (containerId: string, name: string, focusName: boolean) => void;
  handleAddCategory: () => void;
  handleAddOption: (containerId: string) => void;
  handleMoveToContainer: (id: string, containerId: string) => void;
  handleRemoveOption: (id: string) => void;
  handleReorderPosition: (id: string, targetIndex: number) => void;
  handleUpdateOption: (
    id: string,
    apply: (current: OptionObject) => OptionObject,
  ) => void;
  selectOption: (id: string) => void;
}

interface OptionsHandlersDeps {
  commitCategories: (categories: WidgetOptionsCategory[]) => void;
  commitNormalized: (next: NormalizedOptions) => void;
  ensureExpanded: (key: string) => void;
  expandContainerOf: (
    normalized: NormalizedOptions,
    containerId: string,
  ) => void;
  pristineNormalized: NormalizedOptions | null;
  rawCategories: WidgetOptionsCategory[];
  selectedId: string | null;
  setNamingLabel: (label: string | null) => void;
  setPendingFocus: (pendingFocus: PendingFocusTarget | null) => void;
  setSelection: (selection: Selection | null) => void;
}

const buildOptionsHandlers = (
  current: NormalizedOptions,
  deps: OptionsHandlersDeps,
): OptionsHandlers => {
  const {
    commitCategories,
    commitNormalized,
    ensureExpanded,
    expandContainerOf,
    pristineNormalized,
    rawCategories,
    selectedId,
    setNamingLabel,
    setPendingFocus,
    setSelection,
  } = deps;

  const createOption = (
    containerId: string,
    name: string,
    focusName: boolean,
  ): void => {
    const result = buildCreateOptionResult(
      current,
      containerId,
      name,
      focusName,
    );

    commitNormalized(result.next);
    expandContainerOf(result.next, containerId);
    setSelection(result.selection);
    setPendingFocus(result.pendingFocus);
  };

  const handleAddOption = (containerId: string): void => {
    createOption(
      containerId,
      makeUniqueName('newOption', takenNames(current)),
      true,
    );
  };

  const selectOption = (id: string): void =>
    setSelection(selectionOf(current, id));

  const handleUpdateOption = (
    id: string,
    apply: (option: OptionObject) => OptionObject,
  ): void => {
    const freshDraft = useEditorStore.getState().draft;
    if (!freshDraft) return;

    const freshCurrent = normalize(
      freshDraft.params,
      freshDraft.optionsCategories,
    );
    const existingOption = freshCurrent?.optionsById.get(id);
    if (!freshCurrent || !existingOption) return;

    const result = buildUpdateOptionResult(
      freshCurrent,
      id,
      apply(existingOption),
    );

    commitNormalized(result.next);
    if (selectedId === id) {
      setSelection(result.selection);
    }
  };

  const handleRemoveOption = (id: string): void => {
    const result = buildRemoveOptionResult(current, id);

    commitNormalized(result.next);
    if (selectedId === id) {
      setSelection(
        result.fallbackId ? selectionOf(result.next, result.fallbackId) : null,
      );
    }
  };

  const handleMoveToContainer = (id: string, containerId: string): void => {
    const next = buildMoveToContainerResult(
      current,
      id,
      containerId,
      pristineNormalized,
    );

    commitNormalized(next);
    expandContainerOf(next, containerId);
  };

  const handleReorderPosition = (id: string, targetIndex: number): void => {
    commitNormalized(
      reorderOptionInContainer({ id, normalized: current, targetIndex }),
    );
  };

  const handleAddCategory = (): void => {
    const result = buildAddCategoryResult(rawCategories);

    commitCategories(result.categories);
    ensureExpanded(result.label);
    setNamingLabel(result.label);
  };

  return {
    createOption,
    handleAddCategory,
    handleAddOption,
    handleMoveToContainer,
    handleRemoveOption,
    handleReorderPosition,
    handleUpdateOption,
    selectOption,
  };
};

export interface OptionsTabProps {
  draft: Widget;
  isVisible?: boolean;
}

export const OptionsTab = ({
  draft,
  isVisible = true,
}: OptionsTabProps): ReactElement => {
  const setDraftField = useEditorStore((state) => state.setDraftField);
  const pristine = useEditorStore((state) => state.pristine);
  const focusRequest = useEditorUiStore((state) => state.focusRequest);

  const current = useMemo(
    () => normalize(draft.params, draft.optionsCategories),
    [draft.params, draft.optionsCategories],
  );
  const pristineNormalized = useMemo(
    () =>
      pristine ? normalize(pristine.params, pristine.optionsCategories) : null,
    [pristine],
  );
  const rawCategories = useMemo(
    () => parseCategories(draft.optionsCategories),
    [draft.optionsCategories],
  );

  const [requestedView, setRequestedView] = useState<ViewMode>('structured');
  const [selection, setSelection] = useState<Selection | null>(() => {
    const initial = normalize(draft.params, draft.optionsCategories);
    if (!initial || initial.paramOrder.length === 0) {
      return null;
    }

    return selectionOf(initial, initial.paramOrder[0]);
  });
  const [pendingFocus, setPendingFocus] = useState<PendingFocusTarget | null>(
    null,
  );
  const [namingLabel, setNamingLabel] = useState<string | null>(null);
  const [isAddOptionPopoverOpen, setIsAddOptionPopoverOpen] = useState(false);
  const [collapsedKeys, setCollapsedKeys] = useState<Set<string>>(() => {
    const collapsed = new Set<string>();
    parseCategories(draft.optionsCategories).forEach((category) => {
      if (category.expanded === false) {
        collapsed.add(category.label);
      }
    });
    return collapsed;
  });

  const addOptionAnchorRef = useRef<HTMLDivElement>(null);
  const addOptionTriggerRef = useRef<HTMLButtonElement>(null);

  const usageNotes = useMemo(
    () =>
      getOptionUsageNotes({
        example: draft.example,
        jsx: draft.jsx,
        jss: draft.jss,
        params: draft.params,
        prefab: draft.prefab,
      }),
    [draft.jsx, draft.jss, draft.params, draft.prefab, draft.example],
  );
  const warnedNames = useMemo(
    () => collectWarnedNames(usageNotes),
    [usageNotes],
  );

  const paramsErrors = useMemo(
    () => validate('params', draft.params, { widget: draft }).errors,
    [draft],
  );
  const categoriesErrors = useMemo(
    () =>
      validate('optionsCategories', draft.optionsCategories, { widget: draft })
        .errors,
    [draft],
  );

  const viewMode: ViewMode = current ? requestedView : 'json';

  const selectedId =
    selection && current
      ? findOptionIdByOccurrence(current, selection.name, selection.occurrence)
      : null;

  const ensureExpanded = (key: string): void =>
    setCollapsedKeys((previous) => {
      if (!previous.has(key)) {
        return previous;
      }

      const next = new Set(previous);
      next.delete(key);
      return next;
    });

  useEffect(() => {
    const target = resolveOptionsFocusTarget(current, focusRequest);
    if (!target) {
      return;
    }

    setRequestedView(target.view);
    target.expandKeys.forEach(ensureExpanded);

    if (target.selection) {
      setSelection(target.selection);
    }
  }, [focusRequest, current]);

  useEffect(() => {
    if (!isAddOptionPopoverOpen) {
      return undefined;
    }

    const handlePointerDown = (event: MouseEvent): void => {
      if (
        event.target instanceof Node &&
        addOptionAnchorRef.current?.contains(event.target)
      ) {
        return;
      }

      setIsAddOptionPopoverOpen(false);
      addOptionTriggerRef.current?.focus();
    };

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape' || event.defaultPrevented) {
        return;
      }

      setIsAddOptionPopoverOpen(false);
      addOptionTriggerRef.current?.focus();
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isAddOptionPopoverOpen]);

  const commitNormalized = (next: NormalizedOptions): void => {
    const { categoriesJson, paramsJson } = serialize(next, {
      pristineCategoriesJson:
        pristine?.optionsCategories ?? draft.optionsCategories,
      pristineParamsJson: pristine?.params ?? draft.params,
    });

    if (paramsJson !== draft.params) {
      setDraftField('params', paramsJson);
    }

    if (categoriesJson !== draft.optionsCategories) {
      setDraftField('optionsCategories', categoriesJson);
    }
  };

  const commitCategories = (categories: WidgetOptionsCategory[]): void => {
    const serialized = JSON.stringify(categories, null, 2);
    if (serialized === draft.optionsCategories) {
      return;
    }

    setDraftField('optionsCategories', serialized);
  };

  const expandContainerOf = (
    normalized: NormalizedOptions,
    containerId: string,
  ): void => {
    const container = normalized.containers.find(
      (entry) => entry.id === containerId,
    );
    if (container) {
      ensureExpanded(collapseKeyOf(container));
    }
  };

  const handleFocusHandled = (): void => setPendingFocus(null);

  const handleToggleAddOptionPopover = (): void =>
    setIsAddOptionPopoverOpen((isOpen) => !isOpen);

  const handlers = current
    ? buildOptionsHandlers(current, {
        commitCategories,
        commitNormalized,
        ensureExpanded,
        expandContainerOf,
        pristineNormalized,
        rawCategories,
        selectedId,
        setNamingLabel,
        setPendingFocus,
        setSelection,
      })
    : null;

  const handleCreateOptionFromPopover = (
    name: string,
    containerId: string,
  ): void => {
    handlers?.createOption(containerId, name, false);
    setIsAddOptionPopoverOpen(false);
  };

  const handleRemoveCategory = (label: string): void => {
    commitCategories(
      rawCategories.filter((category) => category.label !== label),
    );

    if (namingLabel === label) {
      setNamingLabel(null);
    }
  };

  const handleCommitCategoryName = (
    previousLabel: string,
    nextLabel: string,
  ): void => {
    const trimmed = nextLabel.trim();
    const others = new Set(
      rawCategories
        .filter((category) => category.label !== previousLabel)
        .map((category) => category.label),
    );
    const finalLabel = makeUniqueName(trimmed || previousLabel, others);

    commitCategories(
      rawCategories.map((category) =>
        category.label === previousLabel
          ? { ...category, label: finalLabel }
          : category,
      ),
    );
    setNamingLabel(null);
  };

  const handleToggleCollapse = (key: string): void =>
    setCollapsedKeys((previous) => {
      const next = new Set(previous);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }

      return next;
    });

  const selectedOption =
    selectedId && current ? current.optionsById.get(selectedId) : undefined;
  const warningMessages =
    selection && current
      ? usageNotes.filter((note) => extractQuotedName(note) === selection.name)
      : [];

  const selectedContainer =
    selectedId && current
      ? current.containers.find((entry) => entry.memberIds.includes(selectedId))
      : undefined;
  const addOptionDefaultContainerId =
    selectedContainer?.id ?? UNGROUPED_CONTAINER_ID;
  const isOptionNameTaken = (name: string): boolean =>
    current
      ? [...current.optionsById.values()].some(
          (option) => getOptionName(option) === name,
        )
      : false;

  const viewModeOptions: SegmentedControlOption<ViewMode>[] = [
    { disabled: !current, label: 'Structured', value: 'structured' },
    { label: 'View/edit JSON', value: 'json' },
  ];

  return (
    <div className="flex flex-col gap-6 px-8 py-7">
      <datalist id="option-types">
        {KNOWN_OPTION_TYPES.map((type) => (
          <option key={type} value={type} />
        ))}
      </datalist>

      <div className="flex flex-wrap items-center justify-between gap-5">
        <SegmentedControl
          aria-label="View mode"
          onChange={setRequestedView}
          options={viewModeOptions}
          value={viewMode}
        />
        {viewMode === 'structured' && handlers && (
          <div className="flex gap-4">
            <div className="relative inline-flex" ref={addOptionAnchorRef}>
              <button
                className={ADD_OPTION_BUTTON}
                onClick={handleToggleAddOptionPopover}
                ref={addOptionTriggerRef}
                type="button"
              >
                + Add option
              </button>
              {isAddOptionPopoverOpen && current && (
                <AddOptionPopover
                  containers={current.containers}
                  defaultContainerId={addOptionDefaultContainerId}
                  isNameTaken={isOptionNameTaken}
                  onCreate={handleCreateOptionFromPopover}
                />
              )}
            </div>
            <button
              className={TOOLBAR_BUTTON_BASE}
              onClick={handlers.handleAddCategory}
              type="button"
            >
              + New category
            </button>
          </div>
        )}
      </div>

      <ValidationErrors errors={paramsErrors} />
      <ValidationErrors errors={categoriesErrors} />

      {!current && (
        <p className="m-0 text-base text-danger">
          Params or Options Categories aren&apos;t valid JSON — fix them below
          before switching back to the structured view.
        </p>
      )}

      <div className={viewMode === 'json' ? 'contents' : 'hidden'}>
        <div className="flex flex-col gap-6">
          <InlineCodeEditor
            draft={draft}
            fieldKey="params"
            formatBeforeSave={getWidgetFormatter('params')}
            isVisible={isVisible && viewMode === 'json'}
            language="json"
            title="Options"
            variant="embedded"
          />
          <InlineCodeEditor
            draft={draft}
            fieldKey="optionsCategories"
            formatBeforeSave={getWidgetFormatter('optionsCategories')}
            isVisible={isVisible && viewMode === 'json'}
            language="json"
            title="Options Categories"
            variant="embedded"
          />
        </div>
      </div>

      {current && handlers && (
        <div className={viewMode === 'json' ? 'hidden' : 'contents'}>
          <div className="grid grid-cols-[280px_1fr] items-start gap-6 max-[800px]:grid-cols-1">
            <OptionsOutline
              collapsedKeys={collapsedKeys}
              layout={current}
              namingLabel={namingLabel}
              onAddOption={handlers.handleAddOption}
              onCommitCategoryName={handleCommitCategoryName}
              onCommitNormalized={commitNormalized}
              onRemoveCategory={handleRemoveCategory}
              onSelect={handlers.selectOption}
              onToggleCollapse={handleToggleCollapse}
              selectedId={selectedId}
              warnedNames={warnedNames}
            />
            <div className="min-w-0">
              {selectedOption && selectedId ? (
                <OptionDetailForm
                  isVisible={isVisible && viewMode !== 'json'}
                  layout={current}
                  onFocusHandled={handleFocusHandled}
                  onMoveToContainer={handlers.handleMoveToContainer}
                  onRemoveOption={handlers.handleRemoveOption}
                  onReorderPosition={handlers.handleReorderPosition}
                  onUpdate={handlers.handleUpdateOption}
                  option={selectedOption}
                  optionId={selectedId}
                  pendingFocusField={resolvePendingFocusField(
                    current,
                    pendingFocus,
                    selectedId,
                  )}
                  warningMessages={warningMessages}
                />
              ) : (
                <p className="m-0 rounded-md border border-border bg-surface p-7 text-base text-text-secondary">
                  Select an option to edit it, or add a new one.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
