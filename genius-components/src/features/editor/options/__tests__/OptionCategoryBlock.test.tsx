import { afterEach, describe, expect, mock, test } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import type { OptionsContainer } from '@/lib/options/normalizedOptions';
import {
  OptionCategoryBlock,
  OptionUngroupedBlock,
  type OutlineEntry,
} from '../OptionCategoryBlock';

afterEach(() => {
  cleanup();
});

const noop = (): void => {};

const buildContainer = (
  overrides: Partial<OptionsContainer> = {},
): OptionsContainer => ({
  id: 'cat-0',
  isUngrouped: false,
  label: 'Behavior',
  memberIds: ['opt-0'],
  ...overrides,
});

const entryFor = (id: string, name: string): OutlineEntry => ({
  id,
  option: { name, type: 'string' },
});

interface RenderOverrides {
  container?: OptionsContainer;
  entries?: OutlineEntry[];
  isCollapsed?: boolean;
  isNaming?: boolean;
  onAddOption?: (containerId: string) => void;
  onCommitName?: (label: string) => void;
  onRemoveCategory?: (label: string) => void;
  onToggleCollapse?: () => void;
}

const renderCategoryBlock = ({
  container = buildContainer(),
  entries = [entryFor('opt-0', 'disabled')],
  isCollapsed = false,
  isNaming = false,
  onAddOption = noop,
  onCommitName = noop,
  onRemoveCategory = noop,
  onToggleCollapse = noop,
}: RenderOverrides = {}) =>
  render(
    <OptionCategoryBlock
      container={container}
      entries={entries}
      isCollapsed={isCollapsed}
      isFirst={false}
      isNaming={isNaming}
      onAddOption={onAddOption}
      onCommitName={onCommitName}
      onRemoveCategory={onRemoveCategory}
      onSelect={noop}
      onToggleCollapse={onToggleCollapse}
      selectedId={null}
      warnedNames={new Set()}
    />,
  );

describe('OptionCategoryBlock rendering', () => {
  test('renders the label, member count, and member rows', () => {
    renderCategoryBlock();

    expect(screen.getByText('Behavior')).toBeDefined();
    expect(screen.getByText('1')).toBeDefined();
    expect(screen.getByText('disabled')).toBeDefined();
  });

  test('shows a placeholder message when the category has no members', () => {
    renderCategoryBlock({ entries: [] });

    expect(
      screen.getByText('No options yet — add one or drop an option here.'),
    ).toBeDefined();
  });

  test('hides its body when collapsed', () => {
    renderCategoryBlock({ isCollapsed: true });

    expect(screen.queryByText('disabled')).toBeNull();
  });
});

describe('OptionCategoryBlock collapse toggle', () => {
  test('clicking the header toggle button calls onToggleCollapse', () => {
    const onToggleCollapse = mock((): void => {});
    renderCategoryBlock({ onToggleCollapse });

    fireEvent.click(screen.getByRole('button', { name: 'Collapse category' }));

    expect(onToggleCollapse).toHaveBeenCalledTimes(1);
  });
});

describe('OptionCategoryBlock rename affordance', () => {
  test('shows an editable name input in naming mode, pre-filled with the current label', () => {
    renderCategoryBlock({ isNaming: true });

    expect(screen.getByPlaceholderText('Category name')).toHaveProperty(
      'value',
      'Behavior',
    );
  });

  test('commits the draft name on blur', () => {
    const onCommitName = mock((): void => {});
    renderCategoryBlock({ isNaming: true, onCommitName });

    const input = screen.getByPlaceholderText('Category name');
    fireEvent.change(input, { target: { value: 'Renamed' } });
    fireEvent.blur(input);

    expect(onCommitName).toHaveBeenCalledWith('Renamed');
  });

  test('commits the draft name on Enter', () => {
    const onCommitName = mock((): void => {});
    renderCategoryBlock({ isNaming: true, onCommitName });

    const input = screen.getByPlaceholderText('Category name');
    fireEvent.change(input, { target: { value: 'Renamed' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(onCommitName).toHaveBeenCalledWith('Renamed');
  });

  test('does not render the name input outside naming mode', () => {
    renderCategoryBlock({ isNaming: false });

    expect(screen.queryByPlaceholderText('Category name')).toBeNull();
  });
});

describe('OptionCategoryBlock remove affordance', () => {
  test('clicking the remove button calls onRemoveCategory with the label', () => {
    const onRemoveCategory = mock((): void => {});
    renderCategoryBlock({ onRemoveCategory });

    fireEvent.click(screen.getByLabelText('Remove category Behavior'));

    expect(onRemoveCategory).toHaveBeenCalledWith('Behavior');
  });
});

describe('OptionCategoryBlock add-option affordance', () => {
  test('clicking "+ option" calls onAddOption with the container id', () => {
    const onAddOption = mock((): void => {});
    renderCategoryBlock({ onAddOption });

    fireEvent.click(screen.getByRole('button', { name: '+ option' }));

    expect(onAddOption).toHaveBeenCalledWith('cat-0');
  });
});

describe('OptionUngroupedBlock rendering', () => {
  test('renders the Ungrouped label and members, with no rename/remove affordances', () => {
    render(
      <OptionUngroupedBlock
        container={buildContainer({
          id: 'ungrouped',
          isUngrouped: true,
          label: 'Ungrouped',
          memberIds: ['opt-1'],
        })}
        entries={[entryFor('opt-1', 'label')]}
        isCollapsed={false}
        isFirst
        onAddOption={noop}
        onSelect={noop}
        onToggleCollapse={noop}
        selectedId={null}
        warnedNames={new Set()}
      />,
    );

    expect(screen.getByText('Ungrouped')).toBeDefined();
    expect(screen.getByText('label')).toBeDefined();
    expect(screen.queryByLabelText(/Remove category/)).toBeNull();
    expect(screen.queryByPlaceholderText('Category name')).toBeNull();
  });

  test('clicking "+ option" calls onAddOption with the container id', () => {
    const onAddOption = mock((): void => {});
    render(
      <OptionUngroupedBlock
        container={buildContainer({
          id: 'ungrouped',
          isUngrouped: true,
          label: 'Ungrouped',
          memberIds: ['opt-1'],
        })}
        entries={[entryFor('opt-1', 'label')]}
        isCollapsed={false}
        isFirst
        onAddOption={onAddOption}
        onSelect={noop}
        onToggleCollapse={noop}
        selectedId={null}
        warnedNames={new Set()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: '+ option' }));

    expect(onAddOption).toHaveBeenCalledWith('ungrouped');
  });
});
