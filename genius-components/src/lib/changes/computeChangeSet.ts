import type { DependencySpec } from '@/lib/dependencies';
import { parseJsonArray, parseJsonObject } from '@/lib/json/parseJson';
import type { Widget, WidgetOptionsCategory, WidgetParam } from '@/shared';
import { diffKeyedItemsIndexed } from './keyedDiff';
import { computeLineDelta } from './lineDelta';
import { buildOccurrenceSuffix, countMatching } from './occurrence';
import type {
  ChangeEntry,
  ChangeKind,
  ChangeLocation,
  EditorTab,
} from './types';

const createChangeId = (
  location: ChangeLocation,
  kind: ChangeKind,
  idSuffix = '',
): string =>
  [
    location.tab,
    location.fieldKey,
    `${location.subKey ?? ''}${idSuffix}`,
    kind,
  ].join(':');

const createEntry = (
  location: ChangeLocation,
  kind: ChangeKind,
  summary: string,
  count?: number,
  idSuffix = '',
): ChangeEntry => ({
  count,
  id: createChangeId(location, kind, idSuffix),
  kind,
  location,
  summary,
});

const normalizeScalar = (value: unknown): string => String(value ?? '');

const diffAsOpaqueField = (
  pristine: Widget,
  draft: Widget,
  fieldKey: keyof Widget,
  tab: EditorTab,
  familyLabel: string,
): ChangeEntry[] =>
  normalizeScalar(pristine[fieldKey]) === normalizeScalar(draft[fieldKey])
    ? []
    : [createEntry({ fieldKey, tab }, 'modified', `~ ${familyLabel} modified`)];

const SCALAR_METADATA_FIELDS: (keyof Widget)[] = [
  'displayName',
  'category',
  'description',
  'purpose',
  'instructions',
  'tags',
  'icon',
  'type',
  'metadata',
];

const diffScalarMetadataFields = (
  pristine: Widget,
  draft: Widget,
): ChangeEntry[] =>
  SCALAR_METADATA_FIELDS.filter(
    (key) => normalizeScalar(pristine[key]) !== normalizeScalar(draft[key]),
  ).map((key) =>
    createEntry(
      { fieldKey: key, tab: 'metadata' },
      'modified',
      `~ Metadata · ${key}`,
    ),
  );

const CODE_FIELD_LABELS = { jsx: 'JSX', jss: 'JSS' } as const;

const describeCodeFieldChange = (
  label: string,
  delta: { added: number; removed: number },
): string =>
  delta.added === 0 && delta.removed === 0
    ? `~ ${label}`
    : `~ ${label} · +${delta.added}/-${delta.removed} lines`;

const diffCodeFields = (pristine: Widget, draft: Widget): ChangeEntry[] =>
  (Object.keys(CODE_FIELD_LABELS) as (keyof typeof CODE_FIELD_LABELS)[])
    .filter((key) => pristine[key] !== draft[key])
    .map((key) => {
      const delta = computeLineDelta(pristine[key], draft[key]);
      const hasLineCount = delta.added > 0 || delta.removed > 0;
      const lineCount = hasLineCount ? delta.added + delta.removed : undefined;

      return createEntry(
        { fieldKey: key, tab: 'code' },
        'modified',
        describeCodeFieldChange(CODE_FIELD_LABELS[key], delta),
        lineCount,
      );
    });

interface ArrayFieldConfig<Item> {
  describeAdded: (item: Item) => string;
  describeRemoved: (item: Item) => string;
  familyLabel: string;
  fieldKey: keyof Widget;
  getKey: (item: Item) => string;
  tab: EditorTab;
}

const diffArrayField = <Item>(
  pristine: Widget,
  draft: Widget,
  config: ArrayFieldConfig<Item>,
): ChangeEntry[] => {
  const previousItems = parseJsonArray<Item>(
    normalizeScalar(pristine[config.fieldKey]),
  );
  const nextItems = parseJsonArray<Item>(
    normalizeScalar(draft[config.fieldKey]),
  );

  if (previousItems === null || nextItems === null) {
    return diffAsOpaqueField(
      pristine,
      draft,
      config.fieldKey,
      config.tab,
      config.familyLabel,
    );
  }

  const { added, modified, removed } = diffKeyedItemsIndexed(
    previousItems,
    nextItems,
    config.getKey,
  );

  return [
    ...added.map(({ item, occurrenceIndex }) =>
      createEntry(
        {
          fieldKey: config.fieldKey,
          subKey: config.getKey(item),
          tab: config.tab,
        },
        'added',
        `+ ${config.familyLabel} · ${config.describeAdded(item)}`,
        undefined,
        buildOccurrenceSuffix(
          occurrenceIndex,
          countMatching(nextItems, config.getKey(item), config.getKey),
        ),
      ),
    ),
    ...removed.map(({ item, occurrenceIndex }) =>
      createEntry(
        {
          fieldKey: config.fieldKey,
          subKey: config.getKey(item),
          tab: config.tab,
        },
        'removed',
        `- ${config.familyLabel} · ${config.describeRemoved(item)}`,
        undefined,
        buildOccurrenceSuffix(
          occurrenceIndex,
          countMatching(previousItems, config.getKey(item), config.getKey),
        ),
      ),
    ),
    ...modified.map(({ key, nextOccurrenceIndex }) =>
      createEntry(
        { fieldKey: config.fieldKey, subKey: key, tab: config.tab },
        'modified',
        `~ ${config.familyLabel} · ${key}`,
        undefined,
        buildOccurrenceSuffix(
          nextOccurrenceIndex,
          countMatching(nextItems, key, config.getKey),
        ),
      ),
    ),
  ];
};

interface RecordFieldConfig<Item> {
  describe: (key: string, item: Item) => string;
  familyLabel: string;
  fieldKey: keyof Widget;
  tab: EditorTab;
}

const diffRecordField = <Item>(
  pristine: Widget,
  draft: Widget,
  config: RecordFieldConfig<Item>,
): ChangeEntry[] => {
  const previousRecord = parseJsonObject<Item>(
    normalizeScalar(pristine[config.fieldKey]),
  );
  const nextRecord = parseJsonObject<Item>(
    normalizeScalar(draft[config.fieldKey]),
  );

  if (previousRecord === null || nextRecord === null) {
    return diffAsOpaqueField(
      pristine,
      draft,
      config.fieldKey,
      config.tab,
      config.familyLabel,
    );
  }

  const keys = new Set([
    ...Object.keys(previousRecord),
    ...Object.keys(nextRecord),
  ]);

  return [...keys].flatMap((key) => {
    const hasPrevious = Object.prototype.hasOwnProperty.call(
      previousRecord,
      key,
    );
    const hasNext = Object.prototype.hasOwnProperty.call(nextRecord, key);
    const location: ChangeLocation = {
      fieldKey: config.fieldKey,
      subKey: key,
      tab: config.tab,
    };

    if (hasPrevious && !hasNext) {
      return [
        createEntry(
          location,
          'removed',
          `- ${config.familyLabel} · ${config.describe(key, previousRecord[key])}`,
        ),
      ];
    }

    if (!hasPrevious && hasNext) {
      return [
        createEntry(
          location,
          'added',
          `+ ${config.familyLabel} · ${config.describe(key, nextRecord[key])}`,
        ),
      ];
    }

    if (
      JSON.stringify(previousRecord[key]) !== JSON.stringify(nextRecord[key])
    ) {
      return [
        createEntry(
          location,
          'modified',
          `~ ${config.familyLabel} · ${config.describe(key, nextRecord[key])}`,
        ),
      ];
    }

    return [];
  });
};

interface PageVariableEntry {
  kind: string;
  name: string;
}

const isPageVariableEntry = (value: unknown): value is PageVariableEntry =>
  typeof value === 'object' &&
  value !== null &&
  'kind' in value &&
  'name' in value;

const describePageVariable = (key: string, value: unknown): string =>
  isPageVariableEntry(value) ? `${key} (${value.kind})` : key;

export const computeChangeSet = (
  pristine: Widget,
  draft: Widget,
): ChangeEntry[] => [
  ...diffScalarMetadataFields(pristine, draft),
  ...diffAsOpaqueField(pristine, draft, 'prefab', 'prefab', 'Prefab'),
  ...diffAsOpaqueField(pristine, draft, 'example', 'example', 'Example'),
  ...diffCodeFields(pristine, draft),
  ...diffArrayField<WidgetParam>(pristine, draft, {
    describeAdded: (option) => `${option.name} (${option.type})`,
    describeRemoved: (option) => `${option.name} (${option.type})`,
    familyLabel: 'Options',
    fieldKey: 'params',
    getKey: (option) => option.name,
    tab: 'options',
  }),
  ...diffArrayField<WidgetOptionsCategory>(pristine, draft, {
    describeAdded: (category) => category.label,
    describeRemoved: (category) => category.label,
    familyLabel: 'Options Categories',
    fieldKey: 'optionsCategories',
    getKey: (category) => category.label,
    tab: 'options',
  }),
  ...diffArrayField<string>(pristine, draft, {
    describeAdded: (value) => value,
    describeRemoved: (value) => value,
    familyLabel: 'Triggers',
    fieldKey: 'triggers',
    getKey: (value) => value,
    tab: 'data',
  }),
  ...diffArrayField<DependencySpec>(pristine, draft, {
    describeAdded: (dependency) => dependency.package,
    describeRemoved: (dependency) => dependency.package,
    familyLabel: 'Dependencies',
    fieldKey: 'dependencies',
    getKey: (dependency) => dependency.package,
    tab: 'code',
  }),
  ...diffRecordField<unknown>(pristine, draft, {
    describe: describePageVariable,
    familyLabel: 'Page Variables',
    fieldKey: 'pagevariables',
    tab: 'data',
  }),
];
