import { isDeepEqual } from '@/stores/interactionEditorLogic';
import type {
  Interaction,
  InteractionArgument,
  InteractionOption,
} from '@/shared';
import { formatInteractionIndex } from '../interactionIndexField';
import { INTERACTION_OPTION_FLAGS } from '../interactionOptionFlags';
import { computeInteractionFunctionDelta } from './functionDelta';
import type {
  InteractionChangeGroup,
  InteractionChangeItem,
  InteractionChangeProperty,
  InteractionChangeTree,
} from './types';

const computeDetailsGroup = (
  pristine: Interaction,
  draft: Interaction,
): InteractionChangeGroup => {
  const items: InteractionChangeItem[] = [];

  if (pristine.label !== draft.label) {
    items.push({
      id: 'label',
      kind: 'modified',
      label: 'Label',
      next: draft.label,
      previous: pristine.label,
      revertTarget: { field: 'label', group: 'details' },
    });
  }

  if (pristine.index !== draft.index) {
    items.push({
      id: 'index',
      kind: 'modified',
      label: 'Index',
      next: formatInteractionIndex(draft.index),
      previous: formatInteractionIndex(pristine.index),
      revertTarget: { field: 'index', group: 'details' },
    });
  }

  if (pristine.description !== draft.description) {
    items.push({
      id: 'description',
      kind: 'modified',
      label: 'Description',
      next: draft.description,
      previous: pristine.description,
      revertTarget: { field: 'description', group: 'details' },
    });
  }

  return { count: items.length, groupId: 'details', items, label: 'Details' };
};

const computeFunctionGroup = (
  pristine: Interaction,
  draft: Interaction,
): InteractionChangeGroup => {
  if (pristine.function === draft.function) {
    return { count: 0, groupId: 'function', items: [], label: 'Function' };
  }

  const delta = computeInteractionFunctionDelta(
    pristine.function,
    draft.function,
  );

  return {
    codeHunk: {
      delta,
      id: 'function',
      modified: draft.function,
      original: pristine.function,
      summary: 'function',
    },
    count: 1,
    groupId: 'function',
    items: [],
    label: 'Function',
  };
};

interface OptionFieldDescriptor {
  getValue: (option: InteractionOption) => unknown;
  id: string;
  label: string;
}

const OPTION_FIELD_DESCRIPTORS: OptionFieldDescriptor[] = [
  { getValue: (option) => option.label, id: 'label', label: 'Label' },
  { getValue: (option) => option.info, id: 'info', label: 'Info' },
  { getValue: (option) => option.meta.type, id: 'meta.type', label: 'Type' },
  {
    getValue: (option) => option.meta.source,
    id: 'meta.source',
    label: 'Source',
  },
  ...INTERACTION_OPTION_FLAGS.map(({ changeId, label, read }) => ({
    getValue: read,
    id: changeId,
    label,
  })),
  {
    getValue: (option) => option.configuration?.dependsOn,
    id: 'configuration.dependsOn',
    label: 'Depends on',
  },
];

const stringifyFieldValue = (value: unknown): string | undefined => {
  if (value === undefined) return undefined;
  if (typeof value === 'string') return value;
  if (typeof value === 'boolean') return value ? 'true' : 'false';

  return JSON.stringify(value);
};

const diffOptionFields = (
  previous: InteractionOption,
  next: InteractionOption,
): InteractionChangeProperty[] =>
  OPTION_FIELD_DESCRIPTORS.flatMap(({ getValue, id, label }) => {
    const previousValue = getValue(previous);
    const nextValue = getValue(next);

    if (isDeepEqual(previousValue, nextValue)) return [];

    return [
      {
        id,
        kind: 'modified' as const,
        label,
        next: stringifyFieldValue(nextValue),
        previous: stringifyFieldValue(previousValue),
      },
    ];
  });

const isSameOrder = (previous: string[], next: string[]): boolean =>
  previous.length === next.length &&
  previous.every((value, index) => value === next[index]);

const isSameNameSet = (previous: string[], next: string[]): boolean => {
  if (previous.length !== next.length) return false;

  const nextNames = new Set(next);

  return previous.every((name) => nextNames.has(name));
};

const buildOptionsReorderedItem = (
  pristine: Interaction,
  draft: Interaction,
): InteractionChangeItem[] => {
  const previousOrder = pristine.options.map((option) => option.name);
  const nextOrder = draft.options.map((option) => option.name);

  if (!isSameNameSet(previousOrder, nextOrder)) return [];
  if (isSameOrder(previousOrder, nextOrder)) return [];

  return [{ id: 'reordered:options', kind: 'reordered', label: 'Reordered' }];
};

const computeOptionsGroup = (
  pristine: Interaction,
  draft: Interaction,
): InteractionChangeGroup => {
  const previousByName = new Map(
    pristine.options.map((option) => [option.name, option]),
  );
  const nextByName = new Map(
    draft.options.map((option) => [option.name, option]),
  );

  const removedItems: InteractionChangeItem[] = pristine.options
    .filter((option) => !nextByName.has(option.name))
    .map((option) => ({
      id: `removed:${option.name}`,
      kind: 'removed' as const,
      label: option.name,
      revertTarget: { group: 'options' as const, name: option.name },
    }));

  const addedItems: InteractionChangeItem[] = draft.options
    .filter((option) => !previousByName.has(option.name))
    .map((option) => ({
      id: `added:${option.name}`,
      kind: 'added' as const,
      label: option.name,
      revertTarget: { group: 'options' as const, name: option.name },
    }));

  const modifiedItems: InteractionChangeItem[] = pristine.options.flatMap(
    (previous) => {
      const next = nextByName.get(previous.name);

      if (!next) return [];

      const children = diffOptionFields(previous, next);

      return children.length > 0
        ? [
            {
              children,
              id: `modified:${previous.name}`,
              kind: 'modified' as const,
              label: previous.name,
              revertTarget: { group: 'options' as const, name: previous.name },
            },
          ]
        : [];
    },
  );

  const reorderedItems =
    removedItems.length === 0 && addedItems.length === 0
      ? buildOptionsReorderedItem(pristine, draft)
      : [];

  const items = [
    ...removedItems,
    ...addedItems,
    ...modifiedItems,
    ...reorderedItems,
  ];

  return { count: items.length, groupId: 'options', items, label: 'Options' };
};

const describeArgument = (argument: InteractionArgument): string =>
  argument.option
    ? `${argument.type || '(untyped)'} → ${argument.option}`
    : argument.type || '(untyped)';

const describeArgumentAtPosition = (
  argument: InteractionArgument,
  position: number,
): string => `${describeArgument(argument)} (argument ${position + 1})`;

interface ArgumentFieldDescriptor {
  getValue: (argument: InteractionArgument) => string;
  id: string;
  label: string;
}

const ARGUMENT_FIELD_DESCRIPTORS: ArgumentFieldDescriptor[] = [
  { getValue: (argument) => argument.type, id: 'type', label: 'Type' },
  { getValue: (argument) => argument.option, id: 'option', label: 'Option' },
];

const diffArgumentFields = (
  previous: InteractionArgument,
  next: InteractionArgument,
): InteractionChangeProperty[] =>
  ARGUMENT_FIELD_DESCRIPTORS.flatMap(({ getValue, id, label }) => {
    const previousValue = getValue(previous);
    const nextValue = getValue(next);

    if (previousValue === nextValue) return [];

    return [
      {
        id,
        kind: 'modified' as const,
        label,
        next: nextValue,
        previous: previousValue,
      },
    ];
  });

const serializeArgument = (argument: InteractionArgument): string =>
  JSON.stringify({ option: argument.option, type: argument.type });

const isSameMultiset = (previous: string[], next: string[]): boolean => {
  if (previous.length !== next.length) return false;

  const sortedPrevious = [...previous].sort();
  const sortedNext = [...next].sort();

  return sortedPrevious.every((value, index) => value === sortedNext[index]);
};

const computeArgumentsGroup = (
  pristine: Interaction,
  draft: Interaction,
): InteractionChangeGroup => {
  const previousArguments = pristine.arguments;
  const nextArguments = draft.arguments;
  const previousSerialized = previousArguments.map(serializeArgument);
  const nextSerialized = nextArguments.map(serializeArgument);

  if (isSameMultiset(previousSerialized, nextSerialized)) {
    const items: InteractionChangeItem[] = isSameOrder(
      previousSerialized,
      nextSerialized,
    )
      ? []
      : [{ id: 'reordered:arguments', kind: 'reordered', label: 'Reordered' }];

    return {
      count: items.length,
      groupId: 'arguments',
      items,
      label: 'Arguments',
    };
  }

  const pairedLength = Math.min(previousArguments.length, nextArguments.length);

  const removedItems: InteractionChangeItem[] = previousArguments
    .slice(pairedLength)
    .map((argument, offset) => ({
      id: `removed:${pairedLength + offset}`,
      kind: 'removed' as const,
      label: describeArgumentAtPosition(argument, pairedLength + offset),
    }));

  const addedItems: InteractionChangeItem[] = nextArguments
    .slice(pairedLength)
    .map((argument, offset) => ({
      id: `added:${pairedLength + offset}`,
      kind: 'added' as const,
      label: describeArgumentAtPosition(argument, pairedLength + offset),
    }));

  const modifiedItems: InteractionChangeItem[] = previousArguments
    .slice(0, pairedLength)
    .flatMap((previous, index) => {
      const next = nextArguments[index];
      const children = diffArgumentFields(previous, next);

      return children.length > 0
        ? [
            {
              children,
              id: `modified:${index}`,
              kind: 'modified' as const,
              label: describeArgumentAtPosition(next, index),
            },
          ]
        : [];
    });

  const items = [...removedItems, ...addedItems, ...modifiedItems];

  return {
    count: items.length,
    groupId: 'arguments',
    items,
    label: 'Arguments',
  };
};

export const computeInteractionChangeTree = (
  pristine: Interaction | null,
  draft: Interaction | null,
): InteractionChangeTree => {
  if (!pristine || !draft) {
    return { count: 0, groups: [] };
  }

  const groups = [
    computeDetailsGroup(pristine, draft),
    computeFunctionGroup(pristine, draft),
    computeOptionsGroup(pristine, draft),
    computeArgumentsGroup(pristine, draft),
  ];

  return {
    count: groups.reduce((total, group) => total + group.count, 0),
    groups,
  };
};
