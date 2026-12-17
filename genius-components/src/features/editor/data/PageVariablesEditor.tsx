import { useEffect, useMemo, useState, type ReactElement } from 'react';

import { parseJsonObject } from '@/lib/json/parseJson';
import { parseScalar, stringifyScalar } from '@/lib/json/scalarCodec';
import { validate } from '@/lib/validation';
import { useEditorStore } from '@/stores/editorStore';
import { ValidationErrors } from '@/ui';
import type { PageVariable, Widget } from '@/shared';
import {
  getKindOptions,
  nextVariableKey,
  renameKey as renameVariableKey,
} from './pageVariablesModel';
import {
  ICON_BTN,
  SECTION_COUNT,
  SECTION_EMPTY,
  SECTION_EMPTY_SUB,
  SECTION_EMPTY_TITLE,
  SECTION_HEAD,
  SECTION_HEAD_SPACER,
  sectionButtonClass,
} from '../sectionPrimitives';
import { useFocusTarget } from '../useFocusTarget';

const PV_GRID = 'grid grid-cols-[1.4fr_0.9fr_1fr_32px] items-center gap-4 p-4';

const PV_HEAD_LABEL =
  'text-xs font-semibold tracking-[0.04em] text-text-secondary uppercase';

const CELL_SHARED =
  'w-full rounded-sm border border-transparent bg-transparent px-3 py-2 hover:border-border focus:border-accent focus:bg-surface focus:outline-none';

type CellVariant = 'default' | 'name' | 'value';

const CELL_CLASSES: Record<CellVariant, string> = {
  default: `${CELL_SHARED} font-mono text-base leading-[1.3] font-medium text-text`,
  name: `${CELL_SHARED} font-[Inter,_sans-serif] text-[0.72rem] leading-[1.2] font-normal text-text-secondary`,
  value: `${CELL_SHARED} font-mono text-base leading-[1.3] font-medium text-text-secondary`,
};

const createBlankPageVariable = (): PageVariable => ({
  kind: 'BOOLEAN',
  name: '',
});

interface PageVariableRowProps {
  isFirst: boolean;
  isNew: boolean;
  onCommitDefault: (value: unknown) => void;
  onCommitKind: (value: string) => void;
  onCommitName: (value: string) => void;
  onRemove: () => void;
  onRenameKey: (nextKey: string) => void;
  pageVariable: PageVariable;
  variableKey: string;
}

const PageVariableRow = ({
  isFirst,
  isNew,
  onCommitDefault,
  onCommitKind,
  onCommitName,
  onRemove,
  onRenameKey,
  pageVariable,
  variableKey,
}: PageVariableRowProps): ReactElement => {
  const [keyDraft, setKeyDraft] = useState(variableKey);

  const { isFocused, ref } = useFocusTarget<HTMLDivElement>(
    'pagevariables',
    variableKey,
  );

  useEffect(() => {
    setKeyDraft(variableKey);
  }, [variableKey]);

  const rowClassName = [
    PV_GRID,
    isFirst ? '' : 'border-t border-border',
    isFocused ? 'focus-highlight' : '',
  ]
    .filter((entry) => entry !== '')
    .join(' ');

  return (
    <div className={rowClassName} ref={ref}>
      <div className="flex min-w-0 flex-col gap-1">
        <input
          aria-label="Key"
          autoFocus={isNew}
          className={CELL_CLASSES.default}
          onBlur={() => {
            if (keyDraft !== variableKey) {
              onRenameKey(keyDraft);
            }
          }}
          onChange={(event) => setKeyDraft(event.target.value)}
          onFocus={(event) => {
            if (isNew) event.target.select();
          }}
          value={keyDraft}
        />
        <input
          aria-label="Display name"
          className={CELL_CLASSES.name}
          onChange={(event) => onCommitName(event.target.value)}
          placeholder="Display name (optional)"
          value={pageVariable.name}
        />
      </div>
      <select
        aria-label="Type"
        className={`${CELL_CLASSES.default} cursor-pointer`}
        onChange={(event) => onCommitKind(event.target.value)}
        value={pageVariable.kind}
      >
        {getKindOptions(pageVariable.kind).map((kind) => (
          <option key={kind} value={kind}>
            {kind}
          </option>
        ))}
      </select>
      <input
        aria-label="Default value"
        className={CELL_CLASSES.value}
        onChange={(event) => onCommitDefault(parseScalar(event.target.value))}
        value={stringifyScalar(pageVariable.default)}
      />
      <button
        aria-label={`Remove ${variableKey}`}
        className={ICON_BTN}
        onClick={onRemove}
        type="button"
      >
        ✕
      </button>
    </div>
  );
};

export interface PageVariablesEditorProps {
  draft: Widget;
}

export const PageVariablesEditor = ({
  draft,
}: PageVariablesEditorProps): ReactElement => {
  const setDraftField = useEditorStore((state) => state.setDraftField);
  const [newVariableKey, setNewVariableKey] = useState<string | null>(null);

  const pagevariables = useMemo(
    () => parseJsonObject<PageVariable>(draft.pagevariables),
    [draft],
  );
  const errors = useMemo(
    () =>
      validate('pagevariables', draft.pagevariables, { widget: draft }).errors,
    [draft],
  );

  useEffect(() => {
    setNewVariableKey(null);
  }, [pagevariables]);

  const commit = (next: Record<string, PageVariable>): void => {
    setDraftField('pagevariables', JSON.stringify(next, null, 2));
  };

  if (!pagevariables) {
    return (
      <div className="flex flex-col gap-4">
        <div className={SECTION_HEAD}>
          <h3>Page Variables</h3>
        </div>
        <ValidationErrors errors={errors} />
      </div>
    );
  }

  const entries = Object.entries(pagevariables);

  const renameKey = (key: string, nextKey: string): void => {
    const next = renameVariableKey(pagevariables, key, nextKey);
    if (!next) return;

    commit(next);
  };

  const updateVariable = (key: string, patch: Partial<PageVariable>): void => {
    commit({ ...pagevariables, [key]: { ...pagevariables[key], ...patch } });
  };

  const removeVariable = (key: string): void => {
    const next = { ...pagevariables };
    delete next[key];
    commit(next);
  };

  const addVariable = (): void => {
    const key = nextVariableKey(Object.keys(pagevariables));
    setNewVariableKey(key);
    commit({ ...pagevariables, [key]: createBlankPageVariable() });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className={SECTION_HEAD}>
        <h3>Page Variables</h3>
        <span className={SECTION_COUNT}>{entries.length}</span>
        <div className={SECTION_HEAD_SPACER} />
        {entries.length > 0 && (
          <button
            className={sectionButtonClass('default', 'small')}
            onClick={addVariable}
            type="button"
          >
            + Add variable
          </button>
        )}
      </div>
      <ValidationErrors errors={errors} />
      {entries.length === 0 ? (
        <div className={SECTION_EMPTY}>
          <p className={SECTION_EMPTY_TITLE}>No page variables yet</p>
          <p className={SECTION_EMPTY_SUB}>
            Declare a key, its type, and a default the component reads at
            runtime.
          </p>
          <button
            className={sectionButtonClass('primary', 'small')}
            onClick={addVariable}
            type="button"
          >
            + Add first variable
          </button>
        </div>
      ) : (
        <div className="flex flex-col overflow-hidden rounded-sm border border-border bg-surface">
          <div className={`${PV_GRID} border-b border-border bg-surface-alt`}>
            <span className={PV_HEAD_LABEL}>Key</span>
            <span className={PV_HEAD_LABEL}>Type</span>
            <span className={PV_HEAD_LABEL}>Default</span>
            <span />
          </div>
          {entries.map(([key, pageVariable], index) => (
            <PageVariableRow
              isFirst={index === 0}
              isNew={key === newVariableKey}
              key={key}
              onCommitDefault={(value) =>
                updateVariable(key, { default: value })
              }
              onCommitKind={(kind) => updateVariable(key, { kind })}
              onCommitName={(name) => updateVariable(key, { name })}
              onRemove={() => removeVariable(key)}
              onRenameKey={(nextKey) => renameKey(key, nextKey)}
              pageVariable={pageVariable}
              variableKey={key}
            />
          ))}
        </div>
      )}
    </div>
  );
};
