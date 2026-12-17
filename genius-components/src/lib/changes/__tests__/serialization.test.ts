import { describe, expect, test } from 'bun:test';

import { computeChangeTree, computeRevertedFieldValue } from '@/lib/changes';
import type { Widget, WidgetOptionsCategory } from '@/shared';
import {
  findOptionIdByOccurrence,
  normalize,
  reorderOptionInContainer,
  serialize,
} from '@/lib/options/normalizedOptions';
import { parseField, serializeField, setCategories } from '../fieldCodec';
import {
  duplicateNameWidget,
  interleavedWidget,
  multiFileUpload,
  namelessWidget,
  noCategoriesWidget,
} from '../fixtures';

const roundTripFixtures: { name: string; widget: Widget }[] = [
  {
    name: 'MultiFileUpload (2 categories, interleaved)',
    widget: multiFileUpload,
  },
  { name: 'no categories', widget: noCategoriesWidget },
  { name: 'interleaved params', widget: interleavedWidget },
  { name: 'duplicate option names', widget: duplicateNameWidget },
  { name: 'nameless option', widget: namelessWidget },
];

describe('fieldCodec mirrors editorStore JSON string fields', () => {
  test('serializeField uses two-space indentation', () => {
    expect(serializeField([{ name: 'x' }])).toBe(
      '[\n  {\n    "name": "x"\n  }\n]',
    );
  });

  test('parseField round-trips a serialized value', () => {
    const value = { members: ['a', 'b'], name: 'x' };
    expect(parseField<typeof value>(serializeField(value))).toEqual(value);
  });
});

describe('invariant: load then serialize is byte-identical', () => {
  test.each(roundTripFixtures)('$name params round-trip', ({ widget }) => {
    expect(serializeField(parseField(widget.params))).toBe(widget.params);
  });

  test.each(roundTripFixtures)(
    '$name optionsCategories round-trip',
    ({ widget }) => {
      expect(serializeField(parseField(widget.optionsCategories))).toBe(
        widget.optionsCategories,
      );
    },
  );
});

describe('invariant: no gesture yields an empty change tree', () => {
  test.each(roundTripFixtures)('$name reports no changes', ({ widget }) => {
    const groups = computeChangeTree(widget, widget);
    const totalCount = groups.reduce((sum, group) => sum + group.count, 0);

    expect(totalCount).toBe(0);
  });
});

describe('reorder revert field-independence (write matrix)', () => {
  test('a category list reorder writes optionsCategories only', () => {
    const draft = setCategories(
      multiFileUpload,
      parseField<WidgetOptionsCategory[]>(
        multiFileUpload.optionsCategories,
      ).reverse(),
    );

    expect(draft.params).toBe(multiFileUpload.params);

    const categories = computeRevertedFieldValue(multiFileUpload, draft, {
      fieldKey: 'optionsCategories',
      kind: 'reorder-categories',
    });

    expect(categories).toBe(multiFileUpload.optionsCategories);
  });

  test('an ungrouped reorder writes params only', () => {
    const normalized = normalize(
      interleavedWidget.params,
      interleavedWidget.optionsCategories,
    );
    if (normalized === null) throw new Error('expected normalize to succeed');

    const id = findOptionIdByOccurrence(normalized, 'ungroupedC', 0);
    if (id === null) throw new Error('expected ungroupedC');

    const { categoriesJson, paramsJson } = serialize(
      reorderOptionInContainer({ id, normalized, targetIndex: 0 }),
      {
        pristineCategoriesJson: interleavedWidget.optionsCategories,
        pristineParamsJson: interleavedWidget.params,
      },
    );
    const draft = {
      ...interleavedWidget,
      optionsCategories: categoriesJson,
      params: paramsJson,
    };

    expect(draft.optionsCategories).toBe(interleavedWidget.optionsCategories);

    const params = computeRevertedFieldValue(interleavedWidget, draft, {
      fieldKey: 'params',
      kind: 'reorder-ungrouped',
    });

    expect(params).toBe(interleavedWidget.params);
  });
});
