import { beforeEach, describe, expect, mock, test } from 'bun:test';

import type { Widget } from '@/shared';

import { expectConsoleError } from '../../../scripts/test-preload';
import { createWidgetStore } from '../widgetStore';

const createWidget = mock<(name: string) => Promise<Widget | undefined>>(() =>
  Promise.resolve(undefined),
);
const listWidgets = mock<() => Promise<Widget[]>>(() => Promise.resolve([]));
const updateWidget = mock<
  (name: string, draft: Widget) => Promise<Widget | undefined>
>(() => Promise.resolve(undefined));

const useWidgetStore = createWidgetStore({
  createWidget,
  listWidgets,
  updateWidget,
});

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

beforeEach(() => {
  createWidget.mockClear();
  listWidgets.mockClear();
  updateWidget.mockClear();

  createWidget.mockImplementation(() => Promise.resolve(undefined));
  listWidgets.mockImplementation(() => Promise.resolve([]));
  updateWidget.mockImplementation(() => Promise.resolve(undefined));

  useWidgetStore.setState({ hasLoaded: false, isLoading: false, widgets: [] });
});

describe('useWidgetStore load', () => {
  test('sets isLoading while the request is in flight and populates widgets on success', async () => {
    const widgets = [
      buildWidget({ name: 'Button' }),
      buildWidget({ name: 'Card' }),
    ];
    let resolveList: (value: Widget[]) => void = () => {};
    listWidgets.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveList = resolve;
        }),
    );

    const loadPromise = useWidgetStore.getState().load();

    expect(useWidgetStore.getState().isLoading).toBe(true);
    expect(useWidgetStore.getState().hasLoaded).toBe(false);

    resolveList(widgets);
    await loadPromise;

    expect(useWidgetStore.getState().isLoading).toBe(false);
    expect(useWidgetStore.getState().hasLoaded).toBe(true);
    expect(useWidgetStore.getState().widgets).toEqual(widgets);
  });

  test('settles isLoading to false and hasLoaded to true, leaving widgets empty, when the list call rejects', async () => {
    expectConsoleError('Failed to load widgets');

    listWidgets.mockImplementation(() =>
      Promise.reject(new Error('network error')),
    );

    await useWidgetStore.getState().load();

    expect(useWidgetStore.getState().isLoading).toBe(false);
    expect(useWidgetStore.getState().hasLoaded).toBe(true);
    expect(useWidgetStore.getState().widgets).toEqual([]);
  });
});

describe('useWidgetStore create', () => {
  test('appends the created widget to state and returns it on success', async () => {
    const created = buildWidget({ name: 'NewWidget' });
    createWidget.mockImplementation(() => Promise.resolve(created));
    useWidgetStore.setState({ widgets: [buildWidget({ name: 'Existing' })] });

    const result = await useWidgetStore.getState().create('NewWidget');

    expect(result).toEqual(created);
    expect(
      useWidgetStore.getState().widgets.map((widget: Widget) => widget.name),
    ).toEqual(['Existing', 'NewWidget']);
  });

  test('is a no-op on the widgets array when readonly/create returns undefined', async () => {
    createWidget.mockImplementation(() => Promise.resolve(undefined));
    const existing = [buildWidget({ name: 'Existing' })];
    useWidgetStore.setState({ widgets: existing });

    const result = await useWidgetStore.getState().create('NewWidget');

    expect(result).toBeUndefined();
    expect(useWidgetStore.getState().widgets).toEqual(existing);
  });
});

describe('useWidgetStore update', () => {
  test('rebases the matching widget in state to the server round-trip on success', async () => {
    const saved = buildWidget({ name: 'Button', description: 'formatted' });
    updateWidget.mockImplementation(() => Promise.resolve(saved));
    const original = buildWidget({ name: 'Button', description: 'old' });
    useWidgetStore.setState({ widgets: [original] });
    const draft = buildWidget({ name: 'Button', description: 'new' });

    const result = await useWidgetStore.getState().update('Button', draft);

    expect(result).toEqual(saved);
    expect(useWidgetStore.getState().widgets).toEqual([saved]);
  });

  test('leaves state untouched when the update call fails', async () => {
    updateWidget.mockImplementation(() => Promise.resolve(undefined));
    const original = buildWidget({ name: 'Button', description: 'old' });
    useWidgetStore.setState({ widgets: [original] });
    const draft = buildWidget({ name: 'Button', description: 'new' });

    const result = await useWidgetStore.getState().update('Button', draft);

    expect(result).toBeNull();
    expect(useWidgetStore.getState().widgets).toEqual([original]);
  });

  test('only rebases the widget matching the given name', async () => {
    const saved = buildWidget({ name: 'Button', description: 'updated' });
    updateWidget.mockImplementation(() => Promise.resolve(saved));
    const button = buildWidget({ name: 'Button' });
    const card = buildWidget({ name: 'Card' });
    useWidgetStore.setState({ widgets: [button, card] });
    const draft = buildWidget({ name: 'Button', description: 'updated' });

    await useWidgetStore.getState().update('Button', draft);

    expect(useWidgetStore.getState().widgets).toEqual([saved, card]);
  });
});
