import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
} from 'react';

import { validate } from '@/lib/validation';
import type { DependencySpec } from '@/lib/dependencies';
import { parseJsonArray } from '@/lib/json/parseJson';
import { useDependencyStatusStore } from '@/stores/dependencyStatusStore';
import { useEditorStore } from '@/stores/editorStore';
import { SegmentedControl, ValidationErrors } from '@/ui';
import type { Widget } from '@/shared';
import {
  ICON_BTN,
  SECTION_COUNT,
  SECTION_EMPTY,
  SECTION_EMPTY_CODE,
  SECTION_EMPTY_SUB,
  SECTION_EMPTY_TITLE,
  SECTION_HEAD,
  sectionButtonClass,
} from '../sectionPrimitives';
import { useFocusTarget } from '../useFocusTarget';
import {
  EMPTY_IMPORT_ROW,
  fromImportRows,
  isDependencySpec,
  toImportRow,
  type ImportRow,
} from './importRows';
import {
  PKG_ADD_ROW,
  PKG_ADD_ROW_INPUT,
  PKG_CARET,
  PKG_DETAIL,
  PKG_DETAIL_HEAD,
  PKG_DETAIL_HINT,
  PKG_DETAIL_TITLE,
  PKG_ERROR,
  PKG_ERROR_ICON,
  PKG_FIELD,
  PKG_FIELD_HINT,
  PKG_FIELD_LABEL,
  PKG_ID,
  PKG_IMPORT_LIST,
  PKG_IMPORT_ROW,
  PKG_IMPORT_ROW_HEAD,
  PKG_LABEL_HINT,
  PKG_LIST,
  PKG_NAME,
  PKG_PANEL,
  PKG_ROW,
  PKG_SPEC,
  PKG_SPINNER,
  PKG_STATUS_DOT,
  PKG_STATUS_DOT_FAILED,
  PKG_VERSION,
  pkgImportInputClass,
  statusBadgeClass,
} from './packageStyles';
import {
  getDependencyDetails,
  isValidDependency,
  joinPackageSpec,
  splitPackageSpec,
} from './packageSpec';
import { PackageJsonEditor } from './PackageJsonEditor';

const isV1Spec = (dependency: DependencySpec): boolean => 'label' in dependency;

let importRowIdCounter = 0;

const createImportRowId = (): string => {
  importRowIdCounter += 1;
  return `import-row-${importRowIdCounter}`;
};

interface PackageImportsFieldProps {
  imports: unknown[];
  onChange: (next: unknown[]) => void;
}

const PackageImportsField = ({
  imports,
  onChange,
}: PackageImportsFieldProps): ReactElement => {
  const [rows, setRows] = useState<ImportRow[]>(() =>
    imports.map((entry) => toImportRow(entry, createImportRowId)),
  );

  const commitRows = (nextRows: ImportRow[]): void => {
    setRows(nextRows);
    onChange(fromImportRows(nextRows));
  };

  const updateRow = (index: number, patch: Partial<ImportRow>): void => {
    commitRows(
      rows.map((row, candidateIndex) =>
        candidateIndex === index ? { ...row, ...patch } : row,
      ),
    );
  };

  const removeRow = (index: number): void => {
    commitRows(rows.filter((_, candidateIndex) => candidateIndex !== index));
  };

  const addRow = (): void => {
    setRows((current) => [
      ...current,
      { ...EMPTY_IMPORT_ROW, id: createImportRowId() },
    ]);
  };

  return (
    <div className={PKG_FIELD}>
      <span className={PKG_FIELD_LABEL}>
        Imports
        <span className={PKG_FIELD_HINT}>
          {' '}
          — specifiers the JSX can import, optionally bound to a local alias
        </span>
      </span>
      <div className={PKG_IMPORT_LIST}>
        {rows.length > 0 && (
          <div
            className={`${PKG_IMPORT_ROW} ${PKG_IMPORT_ROW_HEAD}`}
            role="presentation"
          >
            <span>Import</span>
            <span>As</span>
            <span />
          </div>
        )}
        {rows.map((row, index) => {
          const aliasRequired =
            row.importValue.trim() !== '' && row.asValue.trim() === '';

          return (
            <div className={PKG_IMPORT_ROW} key={row.id}>
              <input
                aria-label={`Import ${index + 1}`}
                className={`${pkgImportInputClass()} font-mono`}
                onChange={(event) =>
                  updateRow(index, {
                    importTouched: true,
                    importValue: event.target.value,
                  })
                }
                placeholder="default"
                value={row.importValue}
              />
              <input
                aria-label={`As ${index + 1}`}
                className={`${pkgImportInputClass(aliasRequired)} font-mono`}
                onChange={(event) =>
                  updateRow(index, { asValue: event.target.value })
                }
                placeholder="LocalName"
                title={aliasRequired ? 'Alias required' : undefined}
                value={row.asValue}
              />
              <button
                aria-label={`Remove import row ${index + 1}`}
                className={ICON_BTN}
                onClick={() => removeRow(index)}
                type="button"
              >
                ×
              </button>
            </div>
          );
        })}
        <button
          className={sectionButtonClass('default', 'small')}
          onClick={addRow}
          type="button"
        >
          + Add import
        </button>
      </div>
    </div>
  );
};

type PackageView = 'fields' | 'json';

const PACKAGE_VIEW_OPTIONS: { label: string; value: PackageView }[] = [
  { label: 'Fields', value: 'fields' },
  { label: 'JSON', value: 'json' },
];

interface PackageDetailProps {
  details: Record<string, unknown>;
  isV1: boolean;
  isVisible: boolean;
  onChangeDetails: (next: Record<string, unknown>) => void;
  packageSpec: string;
}

const PackageDetail = ({
  details,
  isV1,
  isVisible,
  onChangeDetails,
  packageSpec,
}: PackageDetailProps): ReactElement => {
  const [view, setView] = useState<PackageView>('fields');

  if (isV1) {
    return (
      <div className={PKG_DETAIL}>
        <span className={PKG_DETAIL_HINT}>
          Legacy v1 package — edited as JSON
        </span>
        <PackageJsonEditor
          isVisible={isVisible}
          onChange={onChangeDetails}
          packageSpec={packageSpec}
          value={details}
        />
      </div>
    );
  }

  return (
    <div className={PKG_DETAIL}>
      <div className={PKG_DETAIL_HEAD}>
        <span className={PKG_DETAIL_TITLE}>Package settings</span>
        <SegmentedControl
          aria-label="View mode"
          onChange={setView}
          options={PACKAGE_VIEW_OPTIONS}
          size="compact"
          value={view}
        />
      </div>

      {view === 'fields' ? (
        <PackageImportsField
          imports={Array.isArray(details.imports) ? details.imports : []}
          onChange={(next) => onChangeDetails({ ...details, imports: next })}
        />
      ) : (
        <PackageJsonEditor
          isVisible={isVisible}
          onChange={onChangeDetails}
          packageSpec={packageSpec}
          value={details}
        />
      )}
    </div>
  );
};

const STATUS_LABEL: Record<'failed' | 'loaded' | 'loading', string> = {
  failed: 'Failed',
  loaded: 'Loaded',
  loading: 'Loading…',
};

interface PackageRowProps {
  dependency: DependencySpec;
  isLast: boolean;
  isVisible: boolean;
  onChange: (next: Record<string, unknown>) => void;
  onRemove: () => void;
}

const PackageRow = ({
  dependency,
  isLast,
  isVisible,
  onChange,
  onRemove,
}: PackageRowProps): ReactElement => {
  const packageSpec = dependency.package;
  const details = getDependencyDetails(dependency);
  const isV1 = isV1Spec(dependency);
  const { name, version } = splitPackageSpec(packageSpec);
  const label = typeof details.label === 'string' ? details.label : '';

  const [isExpanded, setIsExpanded] = useState(false);

  const { isFocused, ref } = useFocusTarget<HTMLDivElement>(
    'dependencies',
    packageSpec,
  );

  const loadStatus = useDependencyStatusStore(
    (state) => state.statuses[packageSpec],
  );

  const itemClassName = [
    isLast ? '' : 'border-b border-border',
    isFocused ? 'focus-highlight' : '',
  ]
    .filter((entry) => entry !== '')
    .join(' ');

  return (
    <div className={itemClassName} ref={ref}>
      <div className={PKG_ROW}>
        <button
          aria-expanded={isExpanded}
          aria-label={
            isExpanded ? `Collapse ${packageSpec}` : `Expand ${packageSpec}`
          }
          className={PKG_CARET}
          onClick={() => setIsExpanded((current) => !current)}
          type="button"
        >
          {isExpanded ? '▼' : '▶'}
        </button>

        <div className={PKG_ID}>
          <span className={`${PKG_SPEC} font-mono`}>
            <span className={PKG_NAME}>{name}</span>
            {version && <span className={PKG_VERSION}>@{version}</span>}
          </span>
          {loadStatus?.status === 'failed' ? (
            <span className={PKG_ERROR}>
              <span aria-hidden="true" className={PKG_ERROR_ICON}>
                ⚠
              </span>
              {loadStatus.message ?? `Failed to load ${packageSpec}`}
            </span>
          ) : (
            label && <span className={PKG_LABEL_HINT}>{label}</span>
          )}
        </div>

        {loadStatus && (
          <span className={statusBadgeClass(loadStatus.status)}>
            {loadStatus.status === 'loading' ? (
              <span aria-hidden="true" className={PKG_SPINNER} />
            ) : (
              <span
                aria-hidden="true"
                className={
                  loadStatus.status === 'failed'
                    ? PKG_STATUS_DOT_FAILED
                    : PKG_STATUS_DOT
                }
              />
            )}
            {STATUS_LABEL[loadStatus.status]}
          </span>
        )}

        <button
          aria-label={`Remove ${packageSpec}`}
          className={ICON_BTN}
          onClick={onRemove}
          title={`Remove ${packageSpec}`}
          type="button"
        >
          ×
        </button>

        {isExpanded && (
          <PackageDetail
            details={details}
            isV1={isV1}
            isVisible={isVisible}
            onChangeDetails={(next) =>
              onChange({ ...next, package: packageSpec })
            }
            packageSpec={packageSpec}
          />
        )}
      </div>
    </div>
  );
};

interface PackageAddRowProps {
  onAdd: (packageSpec: string) => void;
}

const PackageAddRow = ({ onAdd }: PackageAddRowProps): ReactElement => {
  const [name, setName] = useState('');
  const [version, setVersion] = useState('');
  const nameRef = useRef<HTMLInputElement>(null);

  const commit = (): void => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      nameRef.current?.focus();
      return;
    }

    onAdd(joinPackageSpec(trimmedName, version.trim()));
    setName('');
    setVersion('');
    nameRef.current?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    commit();
  };

  return (
    <div className={PKG_ADD_ROW}>
      <span aria-hidden="true" />
      <input
        aria-label="Package name"
        className={`${PKG_ADD_ROW_INPUT} font-mono`}
        onChange={(event) => setName(event.target.value)}
        onKeyDown={onKeyDown}
        placeholder="@scope/package"
        ref={nameRef}
        value={name}
      />
      <input
        aria-label="Version spec"
        className={`${PKG_ADD_ROW_INPUT} font-mono`}
        onChange={(event) => setVersion(event.target.value)}
        onKeyDown={onKeyDown}
        placeholder="^1.0.0"
        value={version}
      />
      <button
        className={sectionButtonClass('primary', 'medium')}
        onClick={commit}
        type="button"
      >
        + Add package
      </button>
      <span aria-hidden="true" />
    </div>
  );
};

interface DependencyRow {
  dependency: DependencySpec;
  id: string;
}

let dependencyRowIdCounter = 0;

const createDependencyRowId = (): string => {
  dependencyRowIdCounter += 1;
  return `pkg-row-${dependencyRowIdCounter}`;
};

const toDependencyRows = (dependencies: DependencySpec[]): DependencyRow[] =>
  dependencies.filter(isValidDependency).map((dependency) => ({
    dependency,
    id: createDependencyRowId(),
  }));

export interface PackagesEditorProps {
  draft: Widget;
  isVisible?: boolean;
}

export const PackagesEditor = ({
  draft,
  isVisible = true,
}: PackagesEditorProps): ReactElement => {
  const setDraftField = useEditorStore((state) => state.setDraftField);

  const dependencies = useMemo(
    () => parseJsonArray<DependencySpec>(draft.dependencies),
    [draft.dependencies],
  );
  const errors = useMemo(
    () => validate('dependencies', draft.dependencies).errors,
    [draft.dependencies],
  );

  const [rows, setRows] = useState<DependencyRow[]>(() =>
    toDependencyRows(dependencies ?? []),
  );
  const lastEmitted = useRef(draft.dependencies);

  useEffect(() => {
    if (draft.dependencies === lastEmitted.current) return;

    setRows(toDependencyRows(dependencies ?? []));
    lastEmitted.current = draft.dependencies;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft.dependencies]);

  const commitRows = (nextRows: DependencyRow[]): void => {
    setRows(nextRows);

    const serialized = JSON.stringify(
      nextRows.map((row) => row.dependency),
      null,
      2,
    );
    lastEmitted.current = serialized;
    setDraftField('dependencies', serialized);
  };

  const addRow = (packageSpec: string): void => {
    commitRows([
      ...rows,
      { dependency: { package: packageSpec }, id: createDependencyRowId() },
    ]);
  };

  if (!dependencies) {
    return (
      <div className="flex flex-col gap-4">
        <div className={SECTION_HEAD}>
          <h3>Packages</h3>
        </div>
        <ValidationErrors errors={errors} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className={SECTION_HEAD}>
        <h3>Packages</h3>
        <span className={SECTION_COUNT}>{rows.length} · from npm</span>
      </div>
      <ValidationErrors errors={errors} />
      {rows.length === 0 ? (
        <div className={SECTION_EMPTY}>
          <p className={SECTION_EMPTY_TITLE}>No packages yet</p>
          <p className={SECTION_EMPTY_SUB}>
            Packages are npm dependencies the component&apos;s{' '}
            <code className={SECTION_EMPTY_CODE}>jsx</code> imports, resolved at
            build time.
          </p>
          <div className={PKG_PANEL}>
            <PackageAddRow onAdd={addRow} />
          </div>
        </div>
      ) : (
        <div className={PKG_PANEL}>
          <div className={PKG_LIST}>
            {rows.map((row, index) => (
              <PackageRow
                dependency={row.dependency}
                isLast={index === rows.length - 1}
                isVisible={isVisible}
                key={row.id}
                onChange={(next) => {
                  if (!isDependencySpec(next)) return;

                  commitRows(
                    rows.map((candidate, candidateIndex) =>
                      candidateIndex === index
                        ? { ...candidate, dependency: next }
                        : candidate,
                    ),
                  );
                }}
                onRemove={() =>
                  commitRows(
                    rows.filter(
                      (_, candidateIndex) => candidateIndex !== index,
                    ),
                  )
                }
              />
            ))}
          </div>
          <PackageAddRow onAdd={addRow} />
        </div>
      )}
    </div>
  );
};
