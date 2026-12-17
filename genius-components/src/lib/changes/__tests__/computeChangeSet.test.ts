import { describe, expect, test } from 'bun:test';

import { computeChangeSet } from '@/lib/changes';
import type { DependencySpec } from '@/lib/dependencies';
import type { Widget, WidgetOptionsCategory, WidgetParam } from '@/shared';
import { makeWidget, serializeField } from '../fieldCodec';

describe('computeChangeSet: no changes', () => {
  test('an unmodified widget reports an empty change set', () => {
    const widget = makeWidget();

    expect(computeChangeSet(widget, widget)).toEqual([]);
  });

  test('a structurally equivalent clone reports an empty change set', () => {
    const widget = makeWidget();

    expect(computeChangeSet(widget, { ...widget })).toEqual([]);
  });
});

describe('computeChangeSet: scalar metadata fields', () => {
  test('a changed displayName reports exactly one metadata entry', () => {
    const pristine = makeWidget();
    const draft = { ...pristine, displayName: 'New Name' };
    const entries = computeChangeSet(pristine, draft);

    expect(entries.length).toBe(1);
    expect(entries[0]).toEqual({
      id: 'metadata:displayName::modified',
      kind: 'modified',
      location: { fieldKey: 'displayName', tab: 'metadata' },
      summary: '~ Metadata · displayName',
    });
  });

  test('an unset optional field normalizes the same as an explicit empty string', () => {
    const pristine = makeWidget();
    const draft = { ...pristine, displayName: '' };

    expect(pristine.displayName).toBeUndefined();
    expect(computeChangeSet(pristine, draft)).toEqual([]);
  });

  test('each scalar metadata field independently produces its own entry', () => {
    const pristine = makeWidget();
    const draft: Widget = {
      ...pristine,
      category: 'Inputs',
      description: 'desc',
      icon: 'icon.svg',
      metadata: '{"allowedTypes":["x"]}',
      purpose: 'purpose',
      tags: 'a,b',
      type: 'widget',
    };
    const entries = computeChangeSet(pristine, draft);
    const fieldKeys = entries.map((entry) => entry.location.fieldKey).sort();

    expect(fieldKeys).toEqual(
      [
        'category',
        'description',
        'icon',
        'metadata',
        'purpose',
        'tags',
        'type',
      ].sort(),
    );
    expect(entries.every((entry) => entry.location.tab === 'metadata')).toBe(
      true,
    );
  });
});

describe('computeChangeSet: opaque prefab and example fields', () => {
  test('an unset prefab on both sides reports no change', () => {
    const widget = makeWidget();

    expect(computeChangeSet(widget, widget)).toEqual([]);
  });

  test('setting prefab reports a modified entry under the prefab tab', () => {
    const pristine = makeWidget();
    const draft = { ...pristine, prefab: '<Prefab />' };
    const entries = computeChangeSet(pristine, draft);

    expect(entries).toEqual([
      {
        id: 'prefab:prefab::modified',
        kind: 'modified',
        location: { fieldKey: 'prefab', tab: 'prefab' },
        summary: '~ Prefab modified',
      },
    ]);
  });

  test('setting example reports a modified entry under the example tab', () => {
    const pristine = makeWidget();
    const draft = { ...pristine, example: '<Example />' };
    const entries = computeChangeSet(pristine, draft);

    expect(entries).toEqual([
      {
        id: 'example:example::modified',
        kind: 'modified',
        location: { fieldKey: 'example', tab: 'example' },
        summary: '~ Example modified',
      },
    ]);
  });
});

describe('computeChangeSet: code fields (jsx/jss)', () => {
  test('a reorder of identical lines changes the field without changing line counts, omitting the delta from the summary', () => {
    const pristine = makeWidget();
    pristine.jsx = 'line1\nline2';
    const draft = { ...pristine, jsx: 'line2\nline1' };
    const entries = computeChangeSet(pristine, draft);

    expect(entries).toEqual([
      {
        count: undefined,
        id: 'code:jsx::modified',
        kind: 'modified',
        location: { fieldKey: 'jsx', tab: 'code' },
        summary: '~ JSX',
      },
    ]);
  });

  test('adding a line to jsx reports the added/removed line counts and a count', () => {
    const pristine = makeWidget();
    pristine.jsx = 'line1';
    const draft = { ...pristine, jsx: 'line1\nline2' };
    const entries = computeChangeSet(pristine, draft);

    expect(entries).toEqual([
      {
        count: 1,
        id: 'code:jsx::modified',
        kind: 'modified',
        location: { fieldKey: 'jsx', tab: 'code' },
        summary: '~ JSX · +1/-0 lines',
      },
    ]);
  });

  test('jss and jsx changes are reported independently', () => {
    const pristine = makeWidget();
    pristine.jsx = 'a';
    pristine.jss = 'b';
    const draft = { ...pristine, jss: 'b\nc', jsx: 'a\na' };
    const fieldKeys = computeChangeSet(pristine, draft)
      .map((entry) => entry.location.fieldKey)
      .sort();

    expect(fieldKeys).toEqual(['jss', 'jsx']);
  });
});

describe('computeChangeSet: params array field', () => {
  test('adding a param reports one added entry describing its name and type', () => {
    const pristine = makeWidget({ params: [] });
    const draft = makeWidget({
      params: [{ name: 'extra', type: 'variable' }],
    });
    const entries = computeChangeSet(pristine, draft);

    expect(entries).toEqual([
      {
        id: 'options:params:extra:added',
        kind: 'added',
        location: { fieldKey: 'params', subKey: 'extra', tab: 'options' },
        summary: '+ Options · extra (variable)',
      },
    ]);
  });

  test('removing a param reports one removed entry describing its name and type', () => {
    const params: WidgetParam[] = [{ name: 'gone', type: 'toggle' }];
    const pristine = makeWidget({ params });
    const draft = makeWidget({ params: [] });
    const entries = computeChangeSet(pristine, draft);

    expect(entries).toEqual([
      {
        id: 'options:params:gone:removed',
        kind: 'removed',
        location: { fieldKey: 'params', subKey: 'gone', tab: 'options' },
        summary: '- Options · gone (toggle)',
      },
    ]);
  });

  test('modifying a param property reports one modified entry keyed by param name', () => {
    const params: WidgetParam[] = [
      { label: 'Old', name: 'x', type: 'variable' },
    ];
    const pristine = makeWidget({ params });
    const draft = makeWidget({
      params: [{ label: 'New', name: 'x', type: 'variable' }],
    });
    const entries = computeChangeSet(pristine, draft);

    expect(entries).toEqual([
      {
        id: 'options:params:x:modified',
        kind: 'modified',
        location: { fieldKey: 'params', subKey: 'x', tab: 'options' },
        summary: '~ Options · x',
      },
    ]);
  });

  test('renaming a param reports separate added and removed entries', () => {
    const pristine = makeWidget({
      params: [{ name: 'before', type: 'variable' }],
    });
    const draft = makeWidget({ params: [{ name: 'after', type: 'variable' }] });
    const kinds = computeChangeSet(pristine, draft)
      .map((entry) => entry.kind)
      .sort();

    expect(kinds).toEqual(['added', 'removed']);
  });

  test('invalid JSON on both sides falls back to an opaque field comparison', () => {
    const pristine = { ...makeWidget(), params: 'not-json' };
    const draft = { ...pristine, params: 'also-not-json' };
    const entries = computeChangeSet(pristine, draft);

    expect(entries).toEqual([
      {
        id: 'options:params::modified',
        kind: 'modified',
        location: { fieldKey: 'params', tab: 'options' },
        summary: '~ Options modified',
      },
    ]);
  });

  test('invalid JSON on only one side still falls back to an opaque field comparison', () => {
    const pristine = makeWidget({ params: [] });
    const draft = { ...pristine, params: 'not-json' };
    const entries = computeChangeSet(pristine, draft);

    expect(entries).toEqual([
      {
        id: 'options:params::modified',
        kind: 'modified',
        location: { fieldKey: 'params', tab: 'options' },
        summary: '~ Options modified',
      },
    ]);
  });

  test('identical invalid JSON on both sides reports no change', () => {
    const pristine = { ...makeWidget(), params: 'not-json' };
    const draft = { ...pristine };

    expect(computeChangeSet(pristine, draft)).toEqual([]);
  });
});

describe('computeChangeSet: optionsCategories array field', () => {
  test('adding a category reports an added entry keyed by label', () => {
    const pristine = makeWidget({ optionsCategories: [] });
    const draft = makeWidget({
      optionsCategories: [{ label: 'Validation', members: [] }],
    });
    const entries = computeChangeSet(pristine, draft);

    expect(entries).toEqual([
      {
        id: 'options:optionsCategories:Validation:added',
        kind: 'added',
        location: {
          fieldKey: 'optionsCategories',
          subKey: 'Validation',
          tab: 'options',
        },
        summary: '+ Options Categories · Validation',
      },
    ]);
  });

  test('removing a category reports a removed entry keyed by label', () => {
    const categories: WidgetOptionsCategory[] = [
      { label: 'Content', members: [] },
    ];
    const pristine = makeWidget({ optionsCategories: categories });
    const draft = makeWidget({ optionsCategories: [] });
    const entries = computeChangeSet(pristine, draft);

    expect(entries).toEqual([
      {
        id: 'options:optionsCategories:Content:removed',
        kind: 'removed',
        location: {
          fieldKey: 'optionsCategories',
          subKey: 'Content',
          tab: 'options',
        },
        summary: '- Options Categories · Content',
      },
    ]);
  });

  test('changing category members reports a modified entry', () => {
    const pristine = makeWidget({
      optionsCategories: [{ label: 'Group', members: ['a'] }],
    });
    const draft = makeWidget({
      optionsCategories: [{ label: 'Group', members: ['a', 'b'] }],
    });
    const entries = computeChangeSet(pristine, draft);

    expect(entries).toEqual([
      {
        id: 'options:optionsCategories:Group:modified',
        kind: 'modified',
        location: {
          fieldKey: 'optionsCategories',
          subKey: 'Group',
          tab: 'options',
        },
        summary: '~ Options Categories · Group',
      },
    ]);
  });
});

describe('computeChangeSet: triggers array field (bare strings)', () => {
  test('a triggers list is diffed by the string values themselves', () => {
    const pristine = makeWidget();
    pristine.triggers = serializeField(['onLoad']);
    const draft = {
      ...pristine,
      triggers: serializeField(['onLoad', 'onSave']),
    };
    const entries = computeChangeSet(pristine, draft);

    expect(entries).toEqual([
      {
        id: 'data:triggers:onSave:added',
        kind: 'added',
        location: { fieldKey: 'triggers', subKey: 'onSave', tab: 'data' },
        summary: '+ Triggers · onSave',
      },
    ]);
  });

  test('removing a trigger reports a removed entry keyed by its value', () => {
    const pristine = makeWidget();
    pristine.triggers = serializeField(['onLoad', 'onSave']);
    const draft = { ...pristine, triggers: serializeField(['onLoad']) };
    const entries = computeChangeSet(pristine, draft);

    expect(entries).toEqual([
      {
        id: 'data:triggers:onSave:removed',
        kind: 'removed',
        location: { fieldKey: 'triggers', subKey: 'onSave', tab: 'data' },
        summary: '- Triggers · onSave',
      },
    ]);
  });
});

describe('computeChangeSet: dependencies array field', () => {
  test('adding a dependency reports an added entry keyed by package name', () => {
    const pristine = makeWidget();
    pristine.dependencies = serializeField([]);
    const dependency: DependencySpec = {
      imports: ['default'],
      label: 'Lib',
      package: 'lib',
    };
    const draft = { ...pristine, dependencies: serializeField([dependency]) };
    const entries = computeChangeSet(pristine, draft);

    expect(entries).toEqual([
      {
        id: 'code:dependencies:lib:added',
        kind: 'added',
        location: { fieldKey: 'dependencies', subKey: 'lib', tab: 'code' },
        summary: '+ Dependencies · lib',
      },
    ]);
  });

  test('removing a dependency reports a removed entry keyed by package name', () => {
    const dependency: DependencySpec = { package: 'lib' };
    const pristine = makeWidget();
    pristine.dependencies = serializeField([dependency]);
    const draft = { ...pristine, dependencies: serializeField([]) };
    const entries = computeChangeSet(pristine, draft);

    expect(entries).toEqual([
      {
        id: 'code:dependencies:lib:removed',
        kind: 'removed',
        location: { fieldKey: 'dependencies', subKey: 'lib', tab: 'code' },
        summary: '- Dependencies · lib',
      },
    ]);
  });
});

describe('computeChangeSet: pagevariables record field', () => {
  test('adding a page variable shaped as {kind, name} includes the kind in the summary', () => {
    const pristine = makeWidget();
    pristine.pagevariables = serializeField({});
    const draft = {
      ...pristine,
      pagevariables: serializeField({
        myVar: { kind: 'string', name: 'myVar' },
      }),
    };
    const entries = computeChangeSet(pristine, draft);

    expect(entries).toEqual([
      {
        id: 'data:pagevariables:myVar:added',
        kind: 'added',
        location: {
          fieldKey: 'pagevariables',
          subKey: 'myVar',
          tab: 'data',
        },
        summary: '+ Page Variables · myVar (string)',
      },
    ]);
  });

  test('a value not shaped as a page variable entry falls back to the bare key in the summary', () => {
    const pristine = makeWidget();
    pristine.pagevariables = serializeField({});
    const draft = {
      ...pristine,
      pagevariables: serializeField({ myVar: 'not-an-entry' }),
    };
    const entries = computeChangeSet(pristine, draft);

    expect(entries[0].summary).toBe('+ Page Variables · myVar');
  });

  test('removing a page variable key reports a removed entry', () => {
    const pristine = makeWidget();
    pristine.pagevariables = serializeField({
      myVar: { kind: 'string', name: 'myVar' },
    });
    const draft = { ...pristine, pagevariables: serializeField({}) };
    const entries = computeChangeSet(pristine, draft);

    expect(entries).toEqual([
      {
        id: 'data:pagevariables:myVar:removed',
        kind: 'removed',
        location: {
          fieldKey: 'pagevariables',
          subKey: 'myVar',
          tab: 'data',
        },
        summary: '- Page Variables · myVar (string)',
      },
    ]);
  });

  test('modifying a page variable value reports a modified entry', () => {
    const pristine = makeWidget();
    pristine.pagevariables = serializeField({
      myVar: { kind: 'string', name: 'myVar' },
    });
    const draft = {
      ...pristine,
      pagevariables: serializeField({
        myVar: { kind: 'number', name: 'myVar' },
      }),
    };
    const entries = computeChangeSet(pristine, draft);

    expect(entries).toEqual([
      {
        id: 'data:pagevariables:myVar:modified',
        kind: 'modified',
        location: {
          fieldKey: 'pagevariables',
          subKey: 'myVar',
          tab: 'data',
        },
        summary: '~ Page Variables · myVar (number)',
      },
    ]);
  });

  test('invalid JSON on both sides falls back to an opaque field comparison', () => {
    const pristine = { ...makeWidget(), pagevariables: 'not-json' };
    const draft = { ...pristine, pagevariables: 'also-not-json' };
    const entries = computeChangeSet(pristine, draft);

    expect(entries).toEqual([
      {
        id: 'data:pagevariables::modified',
        kind: 'modified',
        location: { fieldKey: 'pagevariables', tab: 'data' },
        summary: '~ Page Variables modified',
      },
    ]);
  });

  test('a key present and byte-identical on both sides contributes no entry', () => {
    const pristine = makeWidget();
    pristine.pagevariables = serializeField({
      changedVar: { kind: 'string', name: 'changedVar' },
      unchangedVar: { kind: 'string', name: 'unchangedVar' },
    });
    const draft = {
      ...pristine,
      pagevariables: serializeField({
        changedVar: { kind: 'number', name: 'changedVar' },
        unchangedVar: { kind: 'string', name: 'unchangedVar' },
      }),
    };
    const entries = computeChangeSet(pristine, draft);

    expect(entries).toEqual([
      {
        id: 'data:pagevariables:changedVar:modified',
        kind: 'modified',
        location: {
          fieldKey: 'pagevariables',
          subKey: 'changedVar',
          tab: 'data',
        },
        summary: '~ Page Variables · changedVar (number)',
      },
    ]);
  });
});

describe('computeChangeSet: multiple simultaneous changes', () => {
  test('changes across independent families all surface together', () => {
    const pristine = makeWidget({
      params: [{ name: 'a', type: 'variable' }],
    });
    pristine.displayName = 'Old';
    pristine.jsx = 'line1';

    const draft: Widget = {
      ...pristine,
      displayName: 'New',
      jsx: 'line1\nline2',
      params: serializeField([
        { name: 'a', type: 'variable' },
        { name: 'b', type: 'toggle' },
      ]),
    };
    const entries = computeChangeSet(pristine, draft);
    const tabs = entries.map((entry) => entry.location.tab).sort();

    expect(entries.length).toBe(3);
    expect(tabs).toEqual(['code', 'metadata', 'options']);
  });
});
