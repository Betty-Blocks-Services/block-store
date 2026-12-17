import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

import { useDependencyStatusStore } from '@/stores/dependencyStatusStore';
import { useEditorStore } from '@/stores/editorStore';
import { useEditorUiStore } from '@/stores/editorUiStore';
import type { Widget, WidgetOptionsCategory, WidgetParam } from '@/shared';
import { ChangesPanel } from '../ChangesPanel';
import { makeWidget } from '../fixtures';
import { useChangeReview } from '../useChangeReview';

const BASE_PARAMS: WidgetParam[] = [
  { default: 'Click me', label: 'Label', name: 'label', type: 'variable' },
  { label: 'Icon', name: 'icon', type: 'variable' },
  { label: 'Disabled', name: 'disabled', type: 'toggle', value: false },
];

const BASE_CATEGORIES: WidgetOptionsCategory[] = [
  { expanded: false, label: 'Behavior', members: ['disabled'] },
];

const basePristine: Widget = makeWidget({
  displayName: 'Button',
  name: 'button',
  optionsCategories: JSON.stringify(BASE_CATEGORIES),
  params: JSON.stringify(BASE_PARAMS),
});

const cleanPristine: Widget = makeWidget({
  displayName: 'Box',
  name: 'box',
});

const setWidgets = (pristine: Widget, draft: Widget): void => {
  useEditorStore.setState({
    dirty: JSON.stringify(pristine) !== JSON.stringify(draft),
    draft,
    pristine,
    selectedName: pristine.name,
    switchCount: useEditorStore.getState().switchCount + 1,
  });
};

const Harness = (): ReturnType<typeof ChangesPanel> => {
  const state = useChangeReview();
  return <ChangesPanel {...state} />;
};

beforeEach(() => {
  useEditorStore.getState().discard();
  useEditorStore.setState({
    dirty: false,
    draft: null,
    pristine: null,
    selectedName: null,
    switchCount: 0,
  });
  useEditorUiStore.setState({
    activeTab: 'metadata',
    codeSubTab: 'jss',
    focusRequest: null,
    previewSourceOverride: null,
    rightPaneView: 'playground',
  });
  useDependencyStatusStore.setState({ statuses: {} });
});

afterEach(() => {
  cleanup();
});

describe('ChangesPanel empty states', () => {
  test('shows the "no changes" empty state when there are no changes and no issues', () => {
    setWidgets(cleanPristine, { ...cleanPristine });

    render(
      <MemoryRouter initialEntries={['/component-editor/button/options']}>
        <Harness />
      </MemoryRouter>,
    );

    expect(
      screen.getByText('No changes — draft matches the last save.'),
    ).toBeDefined();
  });

  test('shows the panel header with a ValidationSummary but no change tree when there are issues but no diffs', () => {
    const withDependency: Widget = {
      ...cleanPristine,
      dependencies: JSON.stringify([
        { label: 'left-pad', package: 'left-pad' },
      ]),
    };
    setWidgets(withDependency, { ...withDependency });
    useDependencyStatusStore.setState({
      statuses: { 'left-pad': { message: 'boom', status: 'failed' } },
    });

    render(
      <MemoryRouter initialEntries={['/component-editor/button/options']}>
        <Harness />
      </MemoryRouter>,
    );

    expect(screen.getByText('Changes')).toBeDefined();
    expect(screen.getByText('boom')).toBeDefined();
    expect(screen.queryByText('Metadata')).toBeNull();
  });
});

describe('ChangesPanel tree rendering: groups, items, and properties', () => {
  test('renders a group header per touched tab with its item count badge', () => {
    const draft = { ...basePristine, displayName: 'Primary Button' };
    setWidgets(basePristine, draft);

    render(
      <MemoryRouter initialEntries={['/component-editor/button/options']}>
        <Harness />
      </MemoryRouter>,
    );

    expect(screen.getByText('Metadata')).toBeDefined();
    expect(screen.getByText('displayName')).toBeDefined();

    const header = screen.getByText('Changes');
    expect(header.parentElement?.textContent).toContain('1');
  });

  test('renders a modified option item with a nested property diff, showing the property count label', () => {
    const draft = {
      ...basePristine,
      params: JSON.stringify(
        BASE_PARAMS.map((param) =>
          param.name === 'label' ? { ...param, default: 'Submit' } : param,
        ),
      ),
    };
    setWidgets(basePristine, draft);

    render(
      <MemoryRouter initialEntries={['/component-editor/button/options']}>
        <Harness />
      </MemoryRouter>,
    );

    expect(screen.getByText('Options')).toBeDefined();
    expect(screen.getByText('label')).toBeDefined();
    expect(screen.getByText('1 property')).toBeDefined();

    expect(screen.getByText('default')).toBeDefined();
    expect(screen.getByText('Click me')).toBeDefined();
    expect(screen.getByText('Submit')).toBeDefined();
  });

  test('renders an added option as a leaf item with a before/after-free "add" tag', () => {
    const draft = {
      ...basePristine,
      params: JSON.stringify([
        ...BASE_PARAMS,
        { name: 'tooltip', type: 'variable' },
      ]),
    };
    setWidgets(basePristine, draft);

    render(
      <MemoryRouter initialEntries={['/component-editor/button/options']}>
        <Harness />
      </MemoryRouter>,
    );

    expect(screen.getByText('tooltip (variable)')).toBeDefined();
    expect(screen.getByText('add')).toBeDefined();
  });
});

describe('ChangesPanel badges', () => {
  test('shows an error badge and count on the code group when jss has a syntax error', () => {
    setWidgets(basePristine, { ...basePristine, jss: '{ theme => (' });

    render(
      <MemoryRouter initialEntries={['/component-editor/button/options']}>
        <Harness />
      </MemoryRouter>,
    );

    expect(screen.getByTitle('1 error')).toBeDefined();
  });

  test('shows a dependency-failure warning as an issue entry jumping to the code tab', () => {
    setWidgets(basePristine, {
      ...basePristine,
      dependencies: JSON.stringify([
        { label: 'left-pad', package: 'left-pad' },
      ]),
    });
    useDependencyStatusStore.setState({
      statuses: { 'left-pad': { message: 'boom', status: 'failed' } },
    });

    render(
      <MemoryRouter initialEntries={['/component-editor/button/options']}>
        <Harness />
      </MemoryRouter>,
    );

    expect(screen.getByText('boom')).toBeDefined();

    fireEvent.click(screen.getByText('boom'));

    expect(useEditorUiStore.getState().focusRequest).toEqual({
      fieldKey: 'dependencies',
      subKey: 'left-pad',
      tab: 'code',
    });
    expect(useEditorUiStore.getState().activeTab).toBe('code');
  });
});

describe('ChangesPanel revert actions', () => {
  test('clicking a leaf item revert button reverts just that field in the editor store', () => {
    const draft = { ...basePristine, displayName: 'Primary Button' };
    setWidgets(basePristine, draft);

    render(
      <MemoryRouter initialEntries={['/component-editor/button/options']}>
        <Harness />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByTitle('Revert displayName'));

    expect(useEditorStore.getState().draft?.displayName).toBe('Button');
    expect(useEditorStore.getState().dirty).toBe(false);
  });

  test('clicking a group revert button reverts every field in that tab', () => {
    const draft = { ...basePristine, displayName: 'Primary Button' };
    setWidgets(basePristine, draft);

    render(
      <MemoryRouter initialEntries={['/component-editor/button/options']}>
        <Harness />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByTitle('Revert all in Metadata'));

    expect(useEditorStore.getState().draft?.displayName).toBe('Button');
  });
});

describe('ChangesPanel row interactions: jump and toggle', () => {
  test('clicking a leaf item row (not its revert button) jumps to its location', () => {
    const draft = { ...basePristine, displayName: 'Primary Button' };
    setWidgets(basePristine, draft);

    render(
      <MemoryRouter initialEntries={['/component-editor/button/options']}>
        <Harness />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByText('displayName'));

    expect(useEditorUiStore.getState().focusRequest).toEqual({
      fieldKey: 'displayName',
      tab: 'metadata',
    });
    expect(useEditorUiStore.getState().activeTab).toBe('metadata');
  });

  test('clicking a parent item row toggles its nested properties closed and back open', () => {
    const draft = {
      ...basePristine,
      params: JSON.stringify(
        BASE_PARAMS.map((param) =>
          param.name === 'label' ? { ...param, default: 'Submit' } : param,
        ),
      ),
    };
    setWidgets(basePristine, draft);

    render(
      <MemoryRouter initialEntries={['/component-editor/button/options']}>
        <Harness />
      </MemoryRouter>,
    );

    expect(screen.getByText('default')).toBeDefined();

    fireEvent.click(screen.getByText('label'));
    expect(screen.queryByText('default')).toBeNull();

    fireEvent.click(screen.getByText('label'));
    expect(screen.getByText('default')).toBeDefined();
  });

  test('clicking a group header row toggles its items closed', () => {
    const draft = { ...basePristine, displayName: 'Primary Button' };
    setWidgets(basePristine, draft);

    render(
      <MemoryRouter initialEntries={['/component-editor/button/options']}>
        <Harness />
      </MemoryRouter>,
    );

    expect(screen.getByText('displayName')).toBeDefined();

    fireEvent.click(screen.getByText('Metadata'));

    expect(screen.queryByText('displayName')).toBeNull();
  });
});

describe('ChangesPanel save/discard buttons', () => {
  test('Save is disabled under the readonly test environment even while dirty', () => {
    const draft = { ...basePristine, displayName: 'Primary Button' };
    setWidgets(basePristine, draft);

    render(
      <MemoryRouter initialEntries={['/component-editor/button/options']}>
        <Harness />
      </MemoryRouter>,
    );

    const saveButton = screen.getByRole('button', {
      name: /Save changes/,
    });
    expect(saveButton).toHaveProperty('disabled', true);
  });

  test('Discard all remains enabled and reverts the whole draft back to pristine', () => {
    const draft = {
      ...basePristine,
      params: JSON.stringify([
        ...BASE_PARAMS,
        { name: 'tooltip', type: 'variable' },
      ]),
    };
    setWidgets(basePristine, draft);

    render(
      <MemoryRouter initialEntries={['/component-editor/button/options']}>
        <Harness />
      </MemoryRouter>,
    );

    const discardButton = screen.getByRole('button', {
      name: 'Discard all',
    });
    expect(discardButton).toHaveProperty('disabled', false);

    fireEvent.click(discardButton);

    expect(useEditorStore.getState().draft).toEqual(basePristine);
    expect(useEditorStore.getState().dirty).toBe(false);
  });
});
