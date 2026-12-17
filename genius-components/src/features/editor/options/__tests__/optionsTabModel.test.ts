import { describe, expect, test } from 'bun:test';

import {
  normalize,
  UNGROUPED_CONTAINER_ID,
  type NormalizedOptions,
} from '@/lib/options/normalizedOptions';
import type { FocusRequest } from '@/stores/editorUiStore';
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
} from '../optionsTabModel';

const buildLayout = (): NormalizedOptions => {
  const layout = normalize(
    JSON.stringify([
      { name: 'label', type: 'string' },
      { name: 'label', type: 'string' },
      { name: 'icon', type: 'string' },
    ]),
    JSON.stringify([]),
  );

  if (!layout) {
    throw new Error('expected a valid layout');
  }

  return layout;
};

describe('extractQuotedName', () => {
  test('extracts the first quoted substring', () => {
    expect(extractQuotedName('Option "label" is unused')).toBe('label');
  });

  test('returns undefined when there is no quoted substring', () => {
    expect(extractQuotedName('no quotes here')).toBeUndefined();
  });
});

describe('makeUniqueName', () => {
  test('returns the base name unchanged when not taken', () => {
    expect(makeUniqueName('newOption', new Set())).toBe('newOption');
  });

  test('appends 2 when the base name is taken', () => {
    expect(makeUniqueName('newOption', new Set(['newOption']))).toBe(
      'newOption2',
    );
  });

  test('increments past already-taken suffixes', () => {
    const taken = new Set(['newOption', 'newOption2', 'newOption3']);

    expect(makeUniqueName('newOption', taken)).toBe('newOption4');
  });
});

describe('takenNames', () => {
  test('collects the name of every option in the layout', () => {
    const layout = buildLayout();

    expect(takenNames(layout)).toEqual(new Set(['label', 'icon']));
  });
});

describe('selectionOf', () => {
  test('returns null when the id does not resolve to an option', () => {
    const layout = buildLayout();

    expect(selectionOf(layout, 'missing')).toBeNull();
  });

  test('resolves the name and 0-based occurrence for the first duplicate', () => {
    const layout = buildLayout();

    expect(selectionOf(layout, 'opt-0')).toEqual({
      name: 'label',
      occurrence: 0,
    });
  });

  test('resolves the occurrence for the second duplicate', () => {
    const layout = buildLayout();

    expect(selectionOf(layout, 'opt-1')).toEqual({
      name: 'label',
      occurrence: 1,
    });
  });

  test('resolves occurrence 0 for a uniquely named option', () => {
    const layout = buildLayout();

    expect(selectionOf(layout, 'opt-2')).toEqual({
      name: 'icon',
      occurrence: 0,
    });
  });
});

describe('buildCreateOptionResult', () => {
  test('adds the option to the ungrouped container, selects it and requests name focus', () => {
    const layout = buildLayout();

    const result = buildCreateOptionResult(
      layout,
      UNGROUPED_CONTAINER_ID,
      'newOption',
      true,
    );

    expect(result.next.optionsById.get(result.addedId)).toEqual({
      name: 'newOption',
      type: 'string',
    });
    expect(result.pendingFocus).toEqual({
      field: 'name',
      name: 'newOption',
      occurrence: 0,
    });
    expect(result.selection).toEqual({ name: 'newOption', occurrence: 0 });
  });

  test('requests label focus when focusName is false', () => {
    const layout = buildLayout();

    const result = buildCreateOptionResult(
      layout,
      UNGROUPED_CONTAINER_ID,
      'fromPopover',
      false,
    );

    expect(result.pendingFocus).toEqual({
      field: 'label',
      name: 'fromPopover',
      occurrence: 0,
    });
  });

  test('adds the option as a member of the given named container', () => {
    const layout = normalize(
      JSON.stringify([{ name: 'icon', type: 'string' }]),
      JSON.stringify([{ label: 'Behavior', members: [] }]),
    );
    if (!layout) throw new Error('expected a valid layout');

    const result = buildCreateOptionResult(layout, 'cat-0', 'flag', true);

    const behaviorContainer = result.next.containers.find(
      (container) => container.id === 'cat-0',
    );
    expect(behaviorContainer?.memberIds).toContain(result.addedId);
  });
});

describe('resolvePendingFocusField', () => {
  test('returns null when there is no normalized layout', () => {
    expect(
      resolvePendingFocusField(
        null,
        { field: 'name', name: 'icon', occurrence: 0 },
        'opt-2',
      ),
    ).toBeNull();
  });

  test('returns null when there is no pending focus', () => {
    expect(resolvePendingFocusField(buildLayout(), null, 'opt-2')).toBeNull();
  });

  test('returns null when there is no selected id', () => {
    expect(
      resolvePendingFocusField(
        buildLayout(),
        { field: 'name', name: 'icon', occurrence: 0 },
        null,
      ),
    ).toBeNull();
  });

  test('returns null when the pending focus name+occurrence resolves to a different option than the selection', () => {
    const layout = buildLayout();

    expect(
      resolvePendingFocusField(
        layout,
        { field: 'name', name: 'label', occurrence: 0 },
        'opt-2',
      ),
    ).toBeNull();
  });

  test('returns the field when the pending focus name+occurrence resolves to the selected option', () => {
    const layout = buildLayout();

    expect(
      resolvePendingFocusField(
        layout,
        { field: 'label', name: 'icon', occurrence: 0 },
        'opt-2',
      ),
    ).toBe('label');
  });

  test('resolves duplicate names by occurrence', () => {
    const layout = buildLayout();

    expect(
      resolvePendingFocusField(
        layout,
        { field: 'name', name: 'label', occurrence: 1 },
        'opt-1',
      ),
    ).toBe('name');
  });
});

describe('buildUpdateOptionResult', () => {
  test('applies the new option content and resolves the updated selection', () => {
    const layout = buildLayout();

    const result = buildUpdateOptionResult(layout, 'opt-2', {
      label: 'Icon label',
      name: 'icon',
      type: 'string',
    });

    expect(result.next.optionsById.get('opt-2')).toEqual({
      label: 'Icon label',
      name: 'icon',
      type: 'string',
    });
    expect(result.selection).toEqual({ name: 'icon', occurrence: 0 });
  });
});

describe('buildRemoveOptionResult', () => {
  test('falls back to a sibling within the same container', () => {
    const layout = normalize(
      JSON.stringify([
        { name: 'alpha', type: 'string' },
        { name: 'beta', type: 'string' },
      ]),
      JSON.stringify([{ label: 'Behavior', members: ['alpha', 'beta'] }]),
    );
    if (!layout) throw new Error('expected a valid layout');

    const result = buildRemoveOptionResult(layout, 'opt-0');

    expect(result.fallbackId).toBe('opt-1');
    expect(result.next.optionsById.has('opt-0')).toBe(false);
  });

  test('falls back to any remaining option when the container has no other members', () => {
    const layout = normalize(
      JSON.stringify([
        { name: 'alpha', type: 'string' },
        { name: 'beta', type: 'string' },
      ]),
      JSON.stringify([{ label: 'Behavior', members: ['alpha'] }]),
    );
    if (!layout) throw new Error('expected a valid layout');

    const result = buildRemoveOptionResult(layout, 'opt-0');

    expect(result.fallbackId).toBe('opt-1');
  });

  test('falls back to null when removing the only option', () => {
    const layout = normalize(
      JSON.stringify([{ name: 'alpha', type: 'string' }]),
      JSON.stringify([]),
    );
    if (!layout) throw new Error('expected a valid layout');

    const result = buildRemoveOptionResult(layout, 'opt-0');

    expect(result.fallbackId).toBeNull();
  });
});

describe('buildMoveToContainerResult', () => {
  test('moves the option into the target container when there is no pristine layout', () => {
    const layout = normalize(
      JSON.stringify([{ name: 'alpha', type: 'string' }]),
      JSON.stringify([{ label: 'Behavior', members: [] }]),
    );
    if (!layout) throw new Error('expected a valid layout');

    const next = buildMoveToContainerResult(layout, 'opt-0', 'cat-0', null);

    const behaviorContainer = next.containers.find(
      (container) => container.id === 'cat-0',
    );
    expect(behaviorContainer?.memberIds).toEqual(['opt-0']);
  });

  test('restores the pristine position when the option is moved back to its original container', () => {
    const pristine = normalize(
      JSON.stringify([
        { name: 'alpha', type: 'string' },
        { name: 'beta', type: 'string' },
      ]),
      JSON.stringify([{ label: 'Behavior', members: ['alpha', 'beta'] }]),
    );
    const draft = normalize(
      JSON.stringify([
        { name: 'alpha', type: 'string' },
        { name: 'beta', type: 'string' },
      ]),
      JSON.stringify([{ label: 'Behavior', members: ['beta'] }]),
    );
    if (!pristine || !draft) throw new Error('expected valid layouts');

    const next = buildMoveToContainerResult(draft, 'opt-0', 'cat-0', pristine);

    const behaviorContainer = next.containers.find(
      (container) => container.id === 'cat-0',
    );
    expect(behaviorContainer?.memberIds).toEqual(['opt-0', 'opt-1']);
  });
});

describe('buildAddCategoryResult', () => {
  test('appends a category named "New category" when the name is free', () => {
    const result = buildAddCategoryResult([]);

    expect(result).toEqual({
      categories: [{ label: 'New category', members: [] }],
      label: 'New category',
    });
  });

  test('disambiguates the label when "New category" is already taken', () => {
    const result = buildAddCategoryResult([
      { label: 'New category', members: [] },
    ]);

    expect(result).toEqual({
      categories: [
        { label: 'New category', members: [] },
        { label: 'New category2', members: [] },
      ],
      label: 'New category2',
    });
  });
});

describe('collectWarnedNames', () => {
  test('returns an empty set for no usage notes', () => {
    expect(collectWarnedNames([])).toEqual(new Set());
  });

  test('collects quoted names from usage notes', () => {
    expect(
      collectWarnedNames([
        'Non-listed option in JSX: "foo"',
        'Non-used option: "bar"',
      ]),
    ).toEqual(new Set(['foo', 'bar']));
  });

  test('ignores notes without a quoted name', () => {
    expect(collectWarnedNames(['no quotes here'])).toEqual(new Set());
  });

  test('dedupes repeated names across notes', () => {
    expect(
      collectWarnedNames([
        'Non-listed option in JSX: "foo"',
        'Non-used option: "foo"',
      ]),
    ).toEqual(new Set(['foo']));
  });
});

describe('resolveOptionsFocusTarget', () => {
  const buildGroupedLayout = (): NormalizedOptions => {
    const layout = normalize(
      JSON.stringify([
        { name: 'label', type: 'string' },
        { name: 'icon', type: 'string' },
      ]),
      JSON.stringify([{ label: 'Behavior', members: ['label'] }]),
    );

    if (!layout) {
      throw new Error('expected a valid layout');
    }

    return layout;
  };

  test('returns null when there is no normalized layout', () => {
    expect(
      resolveOptionsFocusTarget(null, { fieldKey: 'params', tab: 'options' }),
    ).toBeNull();
  });

  test('returns null when there is no focus request', () => {
    expect(resolveOptionsFocusTarget(buildLayout(), null)).toBeNull();
  });

  test('returns null when the focus request targets a different tab', () => {
    const focusRequest: FocusRequest = { fieldKey: 'params', tab: 'code' };

    expect(resolveOptionsFocusTarget(buildLayout(), focusRequest)).toBeNull();
  });

  test('params with no subKey expands the ungrouped container and sets no selection', () => {
    const focusRequest: FocusRequest = { fieldKey: 'params', tab: 'options' };

    expect(resolveOptionsFocusTarget(buildLayout(), focusRequest)).toEqual({
      expandKeys: [UNGROUPED_CONTAINER_ID],
      view: 'structured',
    });
  });

  test('params with a subKey resolved to a grouped container expands its category and selects it', () => {
    const focusRequest: FocusRequest = {
      fieldKey: 'params',
      subKey: 'label',
      tab: 'options',
    };

    expect(
      resolveOptionsFocusTarget(buildGroupedLayout(), focusRequest),
    ).toEqual({
      expandKeys: ['Behavior'],
      selection: { name: 'label', occurrence: 0 },
      view: 'structured',
    });
  });

  test('params with a subKey resolved to the ungrouped container expands it and selects it', () => {
    const focusRequest: FocusRequest = {
      fieldKey: 'params',
      subKey: 'icon',
      tab: 'options',
    };

    expect(
      resolveOptionsFocusTarget(buildGroupedLayout(), focusRequest),
    ).toEqual({
      expandKeys: [UNGROUPED_CONTAINER_ID],
      selection: { name: 'icon', occurrence: 0 },
      view: 'structured',
    });
  });

  test('params with a subKey that resolves to no option still sets the selection with no container to expand', () => {
    const focusRequest: FocusRequest = {
      fieldKey: 'params',
      subKey: 'missing',
      tab: 'options',
    };

    expect(
      resolveOptionsFocusTarget(buildGroupedLayout(), focusRequest),
    ).toEqual({
      expandKeys: [],
      selection: { name: 'missing', occurrence: 0 },
      view: 'structured',
    });
  });

  test('optionsCategories with a subKey expands that category and sets no selection', () => {
    const focusRequest: FocusRequest = {
      fieldKey: 'optionsCategories',
      subKey: 'Behavior',
      tab: 'options',
    };

    expect(
      resolveOptionsFocusTarget(buildGroupedLayout(), focusRequest),
    ).toEqual({
      expandKeys: ['Behavior'],
      view: 'structured',
    });
  });

  test('optionsCategories with no subKey expands nothing', () => {
    const focusRequest: FocusRequest = {
      fieldKey: 'optionsCategories',
      tab: 'options',
    };

    expect(
      resolveOptionsFocusTarget(buildGroupedLayout(), focusRequest),
    ).toEqual({
      expandKeys: [],
      view: 'structured',
    });
  });

  test('an unrelated field key on the options tab still forces structured view with no side effects', () => {
    const focusRequest: FocusRequest = { fieldKey: 'metadata', tab: 'options' };

    expect(
      resolveOptionsFocusTarget(buildGroupedLayout(), focusRequest),
    ).toEqual({
      expandKeys: [],
      view: 'structured',
    });
  });
});

describe('parseCategories', () => {
  test('parses a valid categories array', () => {
    expect(parseCategories('[{"label":"Behavior","members":[]}]')).toEqual([
      { label: 'Behavior', members: [] },
    ]);
  });

  test('defaults to an empty array for an empty string', () => {
    expect(parseCategories('')).toEqual([]);
  });

  test('returns an empty array when the parsed JSON is not an array', () => {
    expect(parseCategories('{"label":"Behavior"}')).toEqual([]);
  });

  test('returns an empty array for invalid JSON', () => {
    expect(parseCategories('not json')).toEqual([]);
  });
});
