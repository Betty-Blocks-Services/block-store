import { afterEach, describe, expect, mock, test } from 'bun:test';

import type { Interaction, Widget } from '@/shared';
import type { LintMessage } from '@/shared/api';

import {
  createInteraction,
  createWidget,
  fetchInteractionsExport,
  fetchPrefabsExport,
  fetchWidgetsExport,
  isReadonly,
  lintWidgetField,
  listInteractions,
  listWidgets,
  updateInteraction,
  updateWidget,
} from '../client';

const originalFetch = globalThis.fetch;
const originalViteReadonly = process.env.VITE_READONLY;

const stubFetch = (
  impl: () => Promise<Response>,
): ReturnType<typeof mock<() => Promise<Response>>> => {
  const fetchMock = Object.assign(mock(impl), { preconnect: () => {} });

  globalThis.fetch = fetchMock;

  return fetchMock;
};

const setReadonly = (value: 'true' | 'false'): void => {
  process.env.VITE_READONLY = value;
};

const buildWidget = (overrides: Partial<Widget> = {}): Widget => ({
  category: 'General',
  dependencies: '[]',
  description: '',
  jss: '{}',
  jsx: '<div />',
  metadata: '{}',
  name: 'Button',
  optionsCategories: '[]',
  pagevariables: '[]',
  params: '[]',
  triggers: '[]',
  type: 'widget',
  ...overrides,
});

const buildInteraction = (
  overrides: Partial<Interaction> = {},
): Interaction => ({
  arguments: [],
  description: 'Runs an action',
  function: '() => {}',
  label: 'Run Action',
  name: 'runAction',
  options: [],
  type: 'NATIVE',
  version: '1.0',
  ...overrides,
});

afterEach(() => {
  globalThis.fetch = originalFetch;

  if (originalViteReadonly === undefined) {
    delete process.env.VITE_READONLY;
  } else {
    process.env.VITE_READONLY = originalViteReadonly;
  }
});

describe('isReadonly under bun test', () => {
  test('resolves to true by default (import.meta.env.DEV is unset under bun test)', () => {
    expect(isReadonly).toBe(true);
  });
});

describe('client in readonly mode', () => {
  test('listWidgets fetches the static export and normalizes stringified fields', async () => {
    setReadonly('true');
    const fetchMock = stubFetch(() =>
      Promise.resolve(
        new Response(
          JSON.stringify([
            {
              ...buildWidget(),
              params: [{ name: 'foo', type: 'string' }],
            },
          ]),
        ),
      ),
    );

    const widgets = await listWidgets();

    expect(fetchMock).toHaveBeenCalledWith('/component-store.json');
    expect(widgets).toHaveLength(1);
    expect(widgets[0].params).toBe(
      '[\n  {\n    "name": "foo",\n    "type": "string"\n  }\n]',
    );
  });

  test('listWidgets throws when the response is not ok', async () => {
    setReadonly('true');
    stubFetch(() =>
      Promise.resolve(
        new Response('Internal error', {
          status: 500,
          statusText: 'Internal Server Error',
        }),
      ),
    );

    await expect(listWidgets()).rejects.toThrow(
      'Failed to load widgets: 500 Internal Server Error',
    );
  });

  test('createWidget short-circuits to undefined without calling fetch', async () => {
    setReadonly('true');
    const fetchMock = stubFetch(() => Promise.resolve(new Response('{}')));

    const result = await createWidget('NewWidget');

    expect(result).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('updateWidget short-circuits to undefined without calling fetch', async () => {
    setReadonly('true');
    const fetchMock = stubFetch(() => Promise.resolve(new Response('{}')));

    const result = await updateWidget('Button', buildWidget());

    expect(result).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('listInteractions fetches the static export and derives index from array position', async () => {
    setReadonly('true');
    const first = buildInteraction({ name: 'first' });
    const second = buildInteraction({ name: 'second' });
    const fetchMock = stubFetch(() =>
      Promise.resolve(new Response(JSON.stringify([first, second]))),
    );

    const interactions = await listInteractions();

    expect(fetchMock).toHaveBeenCalledWith('/interactions.json');
    expect(interactions).toEqual([
      { ...first, index: 0 },
      { ...second, index: 1 },
    ]);
  });

  test('listInteractions leaves an already-present index untouched', async () => {
    setReadonly('true');
    const interaction = buildInteraction({ index: 4 });
    const fetchMock = stubFetch(() =>
      Promise.resolve(new Response(JSON.stringify([interaction]))),
    );

    const interactions = await listInteractions();

    expect(fetchMock).toHaveBeenCalledWith('/interactions.json');
    expect(interactions).toEqual([interaction]);
  });

  test('listInteractions throws when the response is not ok', async () => {
    setReadonly('true');
    stubFetch(() =>
      Promise.resolve(
        new Response('Internal error', {
          status: 500,
          statusText: 'Internal Server Error',
        }),
      ),
    );

    await expect(listInteractions()).rejects.toThrow(
      'Failed to load interactions: 500 Internal Server Error',
    );
  });

  test('createInteraction short-circuits to undefined without calling fetch', async () => {
    setReadonly('true');
    const fetchMock = stubFetch(() => Promise.resolve(new Response('{}')));

    const result = await createInteraction('newInteraction');

    expect(result).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('updateInteraction short-circuits to false without calling fetch', async () => {
    setReadonly('true');
    const fetchMock = stubFetch(() => Promise.resolve(new Response('{}')));

    const result = await updateInteraction('runAction', buildInteraction());

    expect(result).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('client in dev mode (VITE_READONLY=false forces the non-readonly branches)', () => {
  test('listWidgets fetches the live endpoint and returns widgets unnormalized', async () => {
    setReadonly('false');
    const widget = buildWidget();
    const fetchMock = stubFetch(() =>
      Promise.resolve(new Response(JSON.stringify([widget]))),
    );

    const widgets = await listWidgets();

    expect(fetchMock).toHaveBeenCalledWith('/api/widgets');
    expect(widgets).toEqual([widget]);
  });

  test('createWidget posts the name and returns the created widget', async () => {
    setReadonly('false');
    const widget = buildWidget({ name: 'NewWidget' });
    const fetchMock = stubFetch(() =>
      Promise.resolve(new Response(JSON.stringify(widget))),
    );

    const result = await createWidget('NewWidget');

    expect(fetchMock).toHaveBeenCalledWith('/api/widgets', {
      body: JSON.stringify({ name: 'NewWidget' }),
      method: 'POST',
    });
    expect(result).toEqual(widget);
  });

  test('createWidget returns undefined when the response is not ok', async () => {
    setReadonly('false');
    stubFetch(() => Promise.resolve(new Response('error', { status: 500 })));

    const result = await createWidget('NewWidget');

    expect(result).toBeUndefined();
  });

  test('updateWidget puts the draft and returns the saved widget on success', async () => {
    setReadonly('false');
    const widget = buildWidget();
    const saved = buildWidget({ jsx: '<div formatted />' });
    const fetchMock = stubFetch(() =>
      Promise.resolve(new Response(JSON.stringify(saved))),
    );

    const result = await updateWidget('Button', widget);

    expect(fetchMock).toHaveBeenCalledWith('/api/widgets/Button', {
      body: JSON.stringify(widget),
      method: 'PUT',
    });
    expect(result).toEqual(saved);
  });

  test('updateWidget returns undefined when the response is not ok', async () => {
    setReadonly('false');
    stubFetch(() => Promise.resolve(new Response('error', { status: 500 })));

    const result = await updateWidget('Button', buildWidget());

    expect(result).toBeUndefined();
  });

  test('lintWidgetField short-circuits to an empty list without calling fetch when readonly', async () => {
    setReadonly('true');
    const fetchMock = stubFetch(() => Promise.resolve(new Response('{}')));

    const result = await lintWidgetField('jsx', '<div />');

    expect(result).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('lintWidgetField posts the source and returns the lint messages', async () => {
    setReadonly('false');
    const messages: LintMessage[] = [
      {
        column: 1,
        line: 1,
        message: "'label' is assigned a value but never used.",
        ruleId: 'no-unused-vars',
        severity: 2,
      },
    ];
    const fetchMock = stubFetch(() =>
      Promise.resolve(new Response(JSON.stringify({ messages }))),
    );

    const result = await lintWidgetField('jsx', 'const label = 1;');

    expect(fetchMock).toHaveBeenCalledWith('/api/lint', {
      body: JSON.stringify({ fieldKey: 'jsx', source: 'const label = 1;' }),
      method: 'POST',
    });
    expect(result).toEqual(messages);
  });

  test('lintWidgetField returns an empty list when the response is not ok', async () => {
    setReadonly('false');
    stubFetch(() => Promise.resolve(new Response('error', { status: 500 })));

    const result = await lintWidgetField('jsx', '<div />');

    expect(result).toEqual([]);
  });

  test('lintWidgetField returns an empty list when the request throws', async () => {
    setReadonly('false');
    stubFetch(() => Promise.reject(new Error('network error')));

    const result = await lintWidgetField('jsx', '<div />');

    expect(result).toEqual([]);
  });

  test('listInteractions fetches the live endpoint', async () => {
    setReadonly('false');
    const interaction = buildInteraction();
    const fetchMock = stubFetch(() =>
      Promise.resolve(new Response(JSON.stringify([interaction]))),
    );

    const interactions = await listInteractions();

    expect(fetchMock).toHaveBeenCalledWith('/api/interactions');
    expect(interactions).toEqual([interaction]);
  });

  test('createInteraction posts the name and returns the created interaction', async () => {
    setReadonly('false');
    const interaction = buildInteraction({ name: 'newInteraction' });
    const fetchMock = stubFetch(() =>
      Promise.resolve(new Response(JSON.stringify(interaction))),
    );

    const result = await createInteraction('newInteraction');

    expect(fetchMock).toHaveBeenCalledWith('/api/interactions', {
      body: JSON.stringify({ name: 'newInteraction' }),
      method: 'POST',
    });
    expect(result).toEqual(interaction);
  });

  test('createInteraction returns undefined when the response is not ok', async () => {
    setReadonly('false');
    stubFetch(() => Promise.resolve(new Response('error', { status: 500 })));

    const result = await createInteraction('newInteraction');

    expect(result).toBeUndefined();
  });

  test('updateInteraction puts the draft and returns true on success', async () => {
    setReadonly('false');
    const interaction = buildInteraction();
    const fetchMock = stubFetch(() => Promise.resolve(new Response('{}')));

    const result = await updateInteraction('runAction', interaction);

    expect(fetchMock).toHaveBeenCalledWith('/api/interactions/runAction', {
      body: JSON.stringify(interaction),
      method: 'PUT',
    });
    expect(result).toBe(true);
  });

  test('updateInteraction returns false when the response is not ok', async () => {
    setReadonly('false');
    stubFetch(() => Promise.resolve(new Response('error', { status: 500 })));

    const result = await updateInteraction('runAction', buildInteraction());

    expect(result).toBe(false);
  });
});

describe('fetchWidgetsExport', () => {
  test('is unaffected by isReadonly and always calls the export endpoint', async () => {
    setReadonly('true');
    const exported = { widgets: [] };
    const fetchMock = stubFetch(() =>
      Promise.resolve(new Response(JSON.stringify(exported))),
    );

    const result = await fetchWidgetsExport();

    expect(fetchMock).toHaveBeenCalledWith('/api/widgets.json');
    expect(result).toEqual(exported);
  });
});

describe('fetchPrefabsExport', () => {
  test('is unaffected by isReadonly and combines the prefabs and templates endpoints', async () => {
    setReadonly('true');
    const prefabs = [{ name: 'Button' }];
    const templates = [{ id: 'template-1' }];
    const fetchMock = Object.assign(
      mock((input: RequestInfo | URL) => {
        const body = input === '/api/prefabs.json' ? prefabs : templates;
        return Promise.resolve(new Response(JSON.stringify(body)));
      }),
      { preconnect: () => {} },
    );
    globalThis.fetch = fetchMock;

    const result = await fetchPrefabsExport();

    expect(fetchMock).toHaveBeenCalledWith('/api/prefabs.json');
    expect(fetchMock).toHaveBeenCalledWith('/api/templates.json');
    expect(result).toEqual({ prefabs, templates });
  });
});

describe('fetchInteractionsExport', () => {
  test('reuses listInteractions, so it resolves the static export in readonly mode', async () => {
    setReadonly('true');
    const interaction = buildInteraction();
    const fetchMock = stubFetch(() =>
      Promise.resolve(new Response(JSON.stringify([interaction]))),
    );

    const result = await fetchInteractionsExport();

    expect(fetchMock).toHaveBeenCalledWith('/interactions.json');
    expect(result).toEqual([interaction]);
  });

  test('strips the positionally-derived index in readonly mode, so it never leaks into the export', async () => {
    setReadonly('true');
    const first = buildInteraction({ name: 'first' });
    const second = buildInteraction({ name: 'second' });
    const fetchMock = stubFetch(() =>
      Promise.resolve(new Response(JSON.stringify([first, second]))),
    );

    const result = await fetchInteractionsExport();

    expect(fetchMock).toHaveBeenCalledWith('/interactions.json');
    result.forEach((interaction) => {
      expect(interaction).not.toHaveProperty('index');
    });
    expect(result).toEqual([first, second]);
  });

  test('resolves the live endpoint in dev mode', async () => {
    setReadonly('false');
    const interaction = buildInteraction();
    const fetchMock = stubFetch(() =>
      Promise.resolve(new Response(JSON.stringify([interaction]))),
    );

    const result = await fetchInteractionsExport();

    expect(fetchMock).toHaveBeenCalledWith('/api/interactions');
    expect(result).toEqual([interaction]);
  });
});
