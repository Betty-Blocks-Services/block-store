import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  mock,
  test,
} from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ComponentType, ReactElement } from 'react';
import type { DiffEditorProps } from '@monaco-editor/react';
import * as libApi from '@/lib/api';

import { MonacoLeafProvider } from '@/lib/monaco';
import { useInteractionEditorStore } from '@/stores/interactionEditorStore';
import type {
  InteractionRevertGroupId,
  InteractionRevertTarget,
} from '@/stores/interactionRevert';
import type { Interaction, InteractionOption } from '@/shared';
import { computeInteractionChangeTree } from '../changes/computeInteractionChangeTree';
import type { InteractionChangeTree } from '../changes/types';

const realLibApi = { ...libApi };

mock.module('@/lib/api', () => ({ ...realLibApi, isReadonly: false }));

// eslint-disable-next-line no-restricted-syntax -- must load after mock.module registers isReadonly:false, which a hoisted static import would bypass; this is the sanctioned genuinely-unreachable-otherwise exception (CLAUDE.md) for exercising the canRevert/enabled-Save-Discard branches that are dead under the default isReadonly:true resolved in bun test
const { InteractionChangesPanel } = await import(
  '../changes/InteractionChangesPanel'
);

afterAll(() => {
  mock.module('@/lib/api', () => realLibApi);
});

const MonacoDiffEditorStub = ((): ReactElement => (
  <div data-testid="diff-stub" />
)) as ComponentType<DiffEditorProps>;

const buildOption = (
  overrides: Partial<InteractionOption> = {},
): InteractionOption => ({
  info: 'Info',
  label: 'Label',
  meta: { type: 'PageVariable' },
  name: 'pageAction',
  ...overrides,
});

const buildInteraction = (
  overrides: Partial<Interaction> = {},
): Interaction => ({
  arguments: [{ option: 'pageAction', type: 'mutationFunction' }],
  description: 'Runs an action',
  function: '() => {}',
  label: 'Run Action',
  name: 'runAction',
  options: [buildOption()],
  type: 'NATIVE',
  version: '1.0',
  ...overrides,
});

const seedStore = (
  overrides: Partial<
    ReturnType<(typeof useInteractionEditorStore)['getState']>
  > = {},
): void => {
  useInteractionEditorStore.setState({
    dirty: false,
    draft: null,
    pristine: null,
    selectedName: null,
    ...overrides,
  });
};

const renderPanel = (
  changeTree: InteractionChangeTree,
  onClose: () => void = () => {},
  isVisible = true,
): ReturnType<typeof render> =>
  render(
    <MonacoLeafProvider value={{ MonacoDiffEditor: MonacoDiffEditorStub }}>
      <InteractionChangesPanel
        changeTree={changeTree}
        isVisible={isVisible}
        onClose={onClose}
      />
    </MonacoLeafProvider>,
  );

beforeEach(() => {
  seedStore();
});

afterEach(() => {
  cleanup();
});

describe('InteractionChangesPanel empty state', () => {
  test('shows the no-changes state and a working close button when not dirty', () => {
    const onClose = mock(() => {});
    seedStore({ dirty: false });

    renderPanel({ count: 0, groups: [] }, onClose);

    expect(
      screen.getByText('No changes — draft matches the last save.'),
    ).toBeDefined();

    fireEvent.click(screen.getByLabelText('Close changes panel'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('InteractionChangesPanel populated tree (isReadonly mocked to false)', () => {
  test('renders details, function, options and arguments changes with revert buttons', () => {
    const pristine = buildInteraction();
    const draft = buildInteraction({
      arguments: [
        { option: 'pageAction', type: 'mutationFunction' },
        { option: '', type: 'newArg' },
      ],
      description: 'Runs a different action',
      function: '() => { return 1; }',
      label: 'Run Other Action',
      options: [
        buildOption({ label: 'Changed label', name: 'pageAction' }),
        buildOption({ name: 'newOption' }),
      ],
    });
    const changeTree = computeInteractionChangeTree(pristine, draft);
    seedStore({ dirty: true, draft, pristine });

    renderPanel(changeTree);

    expect(screen.getByText('Changes')).toBeDefined();
    expect(screen.getByText(String(changeTree.count))).toBeDefined();

    expect(screen.getAllByText('Label').length).toBeGreaterThan(0);
    expect(screen.getByText('Description')).toBeDefined();

    expect(screen.getByText('function')).toBeDefined();
    expect(screen.getByTestId('diff-stub')).toBeDefined();

    expect(screen.getByText('newOption')).toBeDefined();
    expect(screen.getByText('pageAction')).toBeDefined();

    expect(screen.getByLabelText('Revert all in Details')).toBeDefined();
    expect(screen.getByLabelText('Revert Label')).toBeDefined();
    expect(screen.getByLabelText('Revert all in Options')).toBeDefined();
  });

  test('renders a reordered options item without a before/after or revert affordance', () => {
    const pristine = buildInteraction({
      options: [
        buildOption({ name: 'first' }),
        buildOption({ name: 'second' }),
      ],
    });
    const draft = buildInteraction({
      options: [
        buildOption({ name: 'second' }),
        buildOption({ name: 'first' }),
      ],
    });
    const changeTree = computeInteractionChangeTree(pristine, draft);
    seedStore({ dirty: true, draft, pristine });

    renderPanel(changeTree);

    expect(screen.getByText('Reordered')).toBeDefined();
  });

  test('renders an added and a removed argument row', () => {
    const pristine = buildInteraction({
      arguments: [{ option: 'pageAction', type: 'mutationFunction' }],
    });
    const draft = buildInteraction({
      arguments: [
        { option: 'pageAction', type: 'mutationFunction' },
        { option: '', type: 'brandNewArg' },
      ],
    });
    const changeTree = computeInteractionChangeTree(pristine, draft);
    seedStore({ dirty: true, draft, pristine });

    renderPanel(changeTree);

    expect(screen.getByText('brandNewArg (argument 2)')).toBeDefined();

    const removedTree = computeInteractionChangeTree(draft, pristine);
    seedStore({ dirty: true, draft: pristine, pristine: draft });

    cleanup();
    renderPanel(removedTree);

    expect(screen.getByText('brandNewArg (argument 2)')).toBeDefined();
  });
});

describe('InteractionChangesPanel revert actions (isReadonly mocked to false)', () => {
  test('reverting a group calls the store revertGroup with the group id', () => {
    const pristine = buildInteraction();
    const draft = buildInteraction({ label: 'Changed label' });
    const changeTree = computeInteractionChangeTree(pristine, draft);
    const revertGroup = mock<(groupId: InteractionRevertGroupId) => void>(
      () => {},
    );
    seedStore({ dirty: true, draft, pristine, revertGroup });

    renderPanel(changeTree);

    fireEvent.click(screen.getByLabelText('Revert all in Details'));

    expect(revertGroup).toHaveBeenCalledWith('details');
  });

  test('reverting a single item calls the store revertItem with its target', () => {
    const pristine = buildInteraction();
    const draft = buildInteraction({ label: 'Changed label' });
    const changeTree = computeInteractionChangeTree(pristine, draft);
    const revertItem = mock<(target: InteractionRevertTarget) => void>(
      () => {},
    );
    seedStore({ dirty: true, draft, pristine, revertItem });

    renderPanel(changeTree);

    fireEvent.click(screen.getByLabelText('Revert Label'));

    expect(revertItem).toHaveBeenCalledWith({
      field: 'label',
      group: 'details',
    });
  });

  test('Save and Discard all call the store actions', () => {
    const pristine = buildInteraction();
    const draft = buildInteraction({ label: 'Changed label' });
    const changeTree = computeInteractionChangeTree(pristine, draft);
    const save = mock<() => Promise<boolean>>(() => Promise.resolve(true));
    const discard = mock(() => {});
    seedStore({ dirty: true, discard, draft, pristine, save });

    renderPanel(changeTree);

    const saveButton = screen.getByRole('button', { name: 'Save' });
    const discardButton = screen.getByRole('button', { name: 'Discard all' });
    expect(saveButton).toHaveProperty('disabled', false);
    expect(discardButton).toHaveProperty('disabled', false);

    fireEvent.click(saveButton);
    expect(save).toHaveBeenCalledTimes(1);

    fireEvent.click(discardButton);
    expect(discard).toHaveBeenCalledTimes(1);
  });
});
