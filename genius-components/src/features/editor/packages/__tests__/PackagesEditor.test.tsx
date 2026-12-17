import type { ComponentType, ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { EditorProps } from '@monaco-editor/react';

import type { DependencySpec } from '@/lib/dependencies';
import { MonacoLeafProvider } from '@/lib/monaco';
import { useDependencyStatusStore } from '@/stores/dependencyStatusStore';
import { useEditorStore } from '@/stores/editorStore';
import type { Widget } from '@/shared';
import { PackagesEditor } from '../PackagesEditor';

const NullMonacoEditor = (() => null) as ComponentType<EditorProps>;

const renderPackagesEditor = (widget: Widget): ReturnType<typeof render> =>
  render(
    <MonacoLeafProvider value={{ MonacoEditor: NullMonacoEditor }}>
      <PackagesEditor draft={widget} />
    </MonacoLeafProvider>,
  );

const rerenderPackagesEditor = (
  rerender: (element: ReactElement) => void,
  widget: Widget,
): void =>
  rerender(
    <MonacoLeafProvider value={{ MonacoEditor: NullMonacoEditor }}>
      <PackagesEditor draft={widget} />
    </MonacoLeafProvider>,
  );

const buildWidget = (overrides: Partial<Widget> = {}): Widget => ({
  category: 'General',
  dependencies: '[]',
  description: '',
  jss: '{}',
  jsx: '<div />',
  metadata: '{}',
  name: 'Button',
  optionsCategories: '[]',
  pagevariables: '{}',
  params: '[]',
  triggers: '[]',
  type: 'component',
  ...overrides,
});

const withDependencies = (dependencies: DependencySpec[]): string =>
  JSON.stringify(dependencies);

const seedStore = (widget: Widget): void => {
  useEditorStore.setState({
    dirty: false,
    draft: widget,
    pristine: widget,
    selectedName: widget.name,
  });
};

const getDraftDependencies = (): DependencySpec[] => {
  const draft = useEditorStore.getState().draft;
  if (!draft) throw new Error('expected draft to be set');
  return JSON.parse(draft.dependencies);
};

beforeEach(() => {
  useEditorStore.setState({
    dirty: false,
    draft: null,
    pristine: null,
    selectedName: null,
    switchCount: 0,
  });
  useDependencyStatusStore.setState({ statuses: {} });
});

afterEach(() => {
  cleanup();
});

describe('PackagesEditor invalid JSON', () => {
  test('shows only the header and validation errors when dependencies is not valid JSON', () => {
    const widget = buildWidget({ dependencies: '{bad' });
    seedStore(widget);

    renderPackagesEditor(widget);

    expect(screen.getByRole('heading', { name: 'Packages' })).toBeDefined();
    expect(screen.getByRole('list')).toBeDefined();
    expect(screen.queryByText(/from npm/)).toBeNull();
    expect(screen.queryByLabelText('Package name')).toBeNull();
  });
});

describe('PackagesEditor empty state', () => {
  test('shows an empty state and a single add row when there are no packages', () => {
    const widget = buildWidget({ dependencies: '[]' });
    seedStore(widget);

    renderPackagesEditor(widget);

    expect(screen.getByText('No packages yet')).toBeDefined();
    expect(screen.getAllByLabelText('Package name')).toHaveLength(1);
  });
});

describe('PackagesEditor listing', () => {
  test('renders one row per dependency and a count badge', () => {
    const widget = buildWidget({
      dependencies: withDependencies([
        { package: 'react@18.2.0' },
        { package: 'lodash' },
      ]),
    });
    seedStore(widget);

    renderPackagesEditor(widget);

    expect(screen.getByText('2 · from npm')).toBeDefined();
    expect(screen.getByText('react')).toBeDefined();
    expect(screen.getByText('@18.2.0')).toBeDefined();
    expect(screen.getByText('lodash')).toBeDefined();
  });
});

describe('PackagesEditor add package', () => {
  test('adding a package via Enter commits it, clears the inputs and refocuses the name field', () => {
    const widget = buildWidget({
      dependencies: withDependencies([{ package: 'react' }]),
    });
    seedStore(widget);

    renderPackagesEditor(widget);

    const nameInput = screen.getByLabelText('Package name');
    const versionInput = screen.getByLabelText('Version spec');

    fireEvent.change(nameInput, { target: { value: 'lodash' } });
    fireEvent.change(versionInput, { target: { value: '^4.17.0' } });
    fireEvent.keyDown(nameInput, { key: 'Enter' });

    expect(getDraftDependencies()).toEqual([
      { package: 'react' },
      { package: 'lodash@^4.17.0' },
    ]);
    expect(nameInput).toHaveProperty('value', '');
    expect(versionInput).toHaveProperty('value', '');
    expect(document.activeElement).toBe(nameInput);
  });

  test('adding a package via the + button commits it the same way', () => {
    const widget = buildWidget({ dependencies: withDependencies([]) });
    seedStore(widget);

    renderPackagesEditor(widget);

    fireEvent.change(screen.getByLabelText('Package name'), {
      target: { value: 'react' },
    });
    fireEvent.click(screen.getByRole('button', { name: '+ Add package' }));

    expect(getDraftDependencies()).toEqual([{ package: 'react' }]);
  });

  test('a blank package name refocuses the name field without appending', () => {
    const widget = buildWidget({
      dependencies: withDependencies([{ package: 'react' }]),
    });
    seedStore(widget);

    renderPackagesEditor(widget);

    const nameInput = screen.getByLabelText('Package name');
    fireEvent.click(screen.getByRole('button', { name: '+ Add package' }));

    expect(getDraftDependencies()).toEqual([{ package: 'react' }]);
    expect(document.activeElement).toBe(nameInput);
  });
});

describe('PackagesEditor remove package', () => {
  test('removing a package commits the array without it', () => {
    const widget = buildWidget({
      dependencies: withDependencies([
        { package: 'react' },
        { package: 'lodash' },
      ]),
    });
    seedStore(widget);

    renderPackagesEditor(widget);

    fireEvent.click(screen.getByLabelText('Remove react'));

    expect(getDraftDependencies()).toEqual([{ package: 'lodash' }]);
  });
});

describe('PackagesEditor detail expansion', () => {
  test('expanding the caret shows the package detail panel', () => {
    const widget = buildWidget({
      dependencies: withDependencies([{ package: 'chart.js@4.4.0' }]),
    });
    seedStore(widget);

    renderPackagesEditor(widget);

    fireEvent.click(screen.getByLabelText('Expand chart.js@4.4.0'));

    expect(screen.getByText('Package settings')).toBeDefined();
  });

  test('switching to the JSON view renders the PackageJsonEditor', () => {
    const widget = buildWidget({
      dependencies: withDependencies([{ package: 'chart.js@4.4.0' }]),
    });
    seedStore(widget);

    renderPackagesEditor(widget);

    fireEvent.click(screen.getByLabelText('Expand chart.js@4.4.0'));
    fireEvent.click(screen.getByRole('tab', { name: 'JSON' }));

    expect(screen.getByText('chart.js@4.4.0 · json')).toBeDefined();
  });

  test('a legacy v1 package (with a label) is always edited as JSON', () => {
    const widget = buildWidget({
      dependencies: withDependencies([
        { label: 'Chart.js', package: 'chart.js@4.4.0' },
      ]),
    });
    seedStore(widget);

    renderPackagesEditor(widget);

    fireEvent.click(screen.getByLabelText('Expand chart.js@4.4.0'));

    expect(
      screen.getByText('Legacy v1 package — edited as JSON'),
    ).toBeDefined();
    expect(screen.getByText('chart.js@4.4.0 · json')).toBeDefined();
  });
});

describe('PackagesEditor status badges', () => {
  test('a loading status shows the loading badge and spinner', () => {
    const widget = buildWidget({
      dependencies: withDependencies([{ package: 'left-pad@1.3.0' }]),
    });
    seedStore(widget);
    useDependencyStatusStore.setState({
      statuses: { 'left-pad@1.3.0': { status: 'loading' } },
    });

    renderPackagesEditor(widget);

    const badge = screen.getByText('Loading…').closest('span');
    expect(badge?.querySelector('[class*="animate-spin"]')).not.toBeNull();
  });

  test('a loaded status shows the loaded badge', () => {
    const widget = buildWidget({
      dependencies: withDependencies([{ package: 'left-pad@1.3.0' }]),
    });
    seedStore(widget);
    useDependencyStatusStore.setState({
      statuses: { 'left-pad@1.3.0': { status: 'loaded' } },
    });

    renderPackagesEditor(widget);

    expect(screen.getByText('Loaded')).toBeDefined();
  });

  test('a failed status shows the failed badge and the error message in place of the row label', () => {
    const widget = buildWidget({
      dependencies: withDependencies([{ package: 'left-pad@1.3.0' }]),
    });
    seedStore(widget);
    useDependencyStatusStore.setState({
      statuses: {
        'left-pad@1.3.0': { message: 'Network error', status: 'failed' },
      },
    });

    renderPackagesEditor(widget);

    expect(screen.getByText('Network error')).toBeDefined();
    expect(screen.getByText('Failed')).toBeDefined();
  });
});

describe('PackagesEditor malformed dependency entries', () => {
  test('skips entries missing a package field and renders only the valid rows', () => {
    const widget = buildWidget({
      dependencies: JSON.stringify([
        { package: 'react' },
        { label: 'no package here' },
        'bare-string-entry',
        { package: 'lodash' },
      ]),
    });
    seedStore(widget);

    expect(() => renderPackagesEditor(widget)).not.toThrow();

    expect(screen.getByText('2 · from npm')).toBeDefined();
    expect(screen.getByText('react')).toBeDefined();
    expect(screen.getByText('lodash')).toBeDefined();
    expect(screen.queryByText('no package here')).toBeNull();
  });

  test('an external resync to an all-malformed array renders an empty list without crashing', () => {
    const widget = buildWidget({
      dependencies: withDependencies([{ package: 'react' }]),
    });
    seedStore(widget);

    const { rerender } = renderPackagesEditor(widget);

    expect(screen.getByText('1 · from npm')).toBeDefined();

    const nextWidget = buildWidget({
      dependencies: JSON.stringify([{ label: 'still no package' }, null]),
    });

    expect(() => rerenderPackagesEditor(rerender, nextWidget)).not.toThrow();

    expect(screen.getByText('No packages yet')).toBeDefined();
  });
});

describe('PackagesEditor external draft resync', () => {
  test('an external draft.dependencies change resyncs the displayed rows', () => {
    const widget = buildWidget({
      dependencies: withDependencies([{ package: 'react' }]),
    });
    seedStore(widget);

    const { rerender } = renderPackagesEditor(widget);

    expect(screen.getByText('1 · from npm')).toBeDefined();
    expect(screen.getByText('react')).toBeDefined();
    expect(screen.queryByText('lodash')).toBeNull();

    const nextWidget = buildWidget({
      dependencies: withDependencies([
        { package: 'react' },
        { package: 'lodash' },
      ]),
    });

    rerenderPackagesEditor(rerender, nextWidget);

    expect(screen.getByText('2 · from npm')).toBeDefined();
    expect(screen.getByText('lodash')).toBeDefined();
  });
});

describe('PackagesEditor imports field with pre-existing imports', () => {
  test('expanding a package that already has imports renders one row per existing entry', () => {
    const widget = buildWidget({
      dependencies: withDependencies([
        {
          imports: [{ as: 'DefaultExport', import: 'default' }],
          package: 'chart.js@4.4.0',
        },
      ]),
    });
    seedStore(widget);

    renderPackagesEditor(widget);

    fireEvent.click(screen.getByLabelText('Expand chart.js@4.4.0'));

    expect(screen.getByLabelText('Import 1')).toHaveProperty(
      'value',
      'default',
    );
    expect(screen.getByLabelText('As 1')).toHaveProperty(
      'value',
      'DefaultExport',
    );
  });
});

describe('PackagesEditor imports field with a sibling package', () => {
  test('editing one package leaves a sibling package untouched in the committed array', () => {
    const widget = buildWidget({
      dependencies: withDependencies([
        { package: 'lodash' },
        { package: 'chart.js@4.4.0' },
      ]),
    });
    seedStore(widget);

    renderPackagesEditor(widget);

    fireEvent.click(screen.getByLabelText('Expand chart.js@4.4.0'));
    fireEvent.click(screen.getByRole('button', { name: '+ Add import' }));

    fireEvent.change(screen.getByLabelText('Import 1'), {
      target: { value: 'default' },
    });
    fireEvent.change(screen.getByLabelText('As 1'), {
      target: { value: 'DefaultExport' },
    });

    expect(getDraftDependencies()).toEqual([
      { package: 'lodash' },
      {
        imports: [{ as: 'DefaultExport', import: 'default' }],
        package: 'chart.js@4.4.0',
      },
    ]);
  });
});

describe('PackagesEditor imports field', () => {
  test('adding, editing and removing import rows commits the derived imports array, with alias-required styling', () => {
    const widget = buildWidget({
      dependencies: withDependencies([{ package: 'chart.js@4.4.0' }]),
    });
    seedStore(widget);

    renderPackagesEditor(widget);

    fireEvent.click(screen.getByLabelText('Expand chart.js@4.4.0'));
    fireEvent.click(screen.getByRole('button', { name: '+ Add import' }));

    const importInput = screen.getByLabelText('Import 1');
    const asInput = screen.getByLabelText('As 1');

    fireEvent.change(importInput, { target: { value: 'default' } });

    expect(asInput.className).toContain('border-danger');
    expect(getDraftDependencies()[0]).toEqual({
      imports: [],
      package: 'chart.js@4.4.0',
    });

    fireEvent.change(asInput, { target: { value: 'DefaultExport' } });

    expect(asInput.className).not.toContain('border-danger');
    expect(getDraftDependencies()[0]).toEqual({
      imports: [{ as: 'DefaultExport', import: 'default' }],
      package: 'chart.js@4.4.0',
    });

    fireEvent.change(importInput, { target: { value: 'named1, named2' } });

    expect(getDraftDependencies()[0]).toEqual({
      imports: [{ as: 'DefaultExport', import: ['named1', 'named2'] }],
      package: 'chart.js@4.4.0',
    });

    fireEvent.click(screen.getByLabelText('Remove import row 1'));

    expect(getDraftDependencies()[0]).toEqual({
      imports: [],
      package: 'chart.js@4.4.0',
    });
  });
});
