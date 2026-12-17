import { afterEach, describe, expect, mock, test } from 'bun:test';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';

import type { OptionsContainer } from '@/lib/options/normalizedOptions';
import { AddOptionPopover } from '../AddOptionPopover';

afterEach(() => {
  cleanup();
});

const CONTAINERS: OptionsContainer[] = [
  { id: 'ungrouped', isUngrouped: true, label: 'Ungrouped', memberIds: [] },
  { id: 'cat-0', isUngrouped: false, label: 'Behavior', memberIds: [] },
];

const noop = (): void => {};

interface RenderOverrides {
  containers?: OptionsContainer[];
  defaultContainerId?: string;
  isNameTaken?: (name: string) => boolean;
  onCreate?: (name: string, containerId: string) => void;
}

const renderPopover = ({
  containers = CONTAINERS,
  defaultContainerId = 'ungrouped',
  isNameTaken = () => false,
  onCreate = noop,
}: RenderOverrides = {}) =>
  render(
    <AddOptionPopover
      containers={containers}
      defaultContainerId={defaultContainerId}
      isNameTaken={isNameTaken}
      onCreate={onCreate}
    />,
  );

describe('AddOptionPopover open state', () => {
  test('renders as a dialog with a Name field, a Category select, and a disabled Create button', () => {
    renderPopover();

    expect(screen.getByRole('dialog', { name: 'Add option' })).toBeDefined();
    expect(screen.getByLabelText('Name')).toHaveProperty('value', '');
    expect(screen.getByRole('button', { name: 'Create' })).toHaveProperty(
      'disabled',
      true,
    );
  });

  test('lists every container as a category option, defaulting to the given container', () => {
    renderPopover({ defaultContainerId: 'cat-0' });

    const select: HTMLSelectElement = screen.getByLabelText('Category');
    expect(select.value).toBe('cat-0');
    expect(
      Array.from(select.options).map((option) => option.textContent),
    ).toEqual(['Ungrouped', 'Behavior']);
  });
});

describe('AddOptionPopover validation', () => {
  test('Create stays disabled while the name is empty', () => {
    renderPopover();

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: '  ' },
    });

    expect(screen.getByRole('button', { name: 'Create' })).toHaveProperty(
      'disabled',
      true,
    );
  });

  test('shows a "Name is required" hint only after the field has been touched (blurred) while empty', () => {
    renderPopover();

    expect(screen.queryByText('Name is required')).toBeNull();

    fireEvent.blur(screen.getByLabelText('Name'));

    expect(screen.getByText('Name is required')).toBeDefined();
  });

  test('rejects a duplicate name: shows a hint and keeps Create disabled', () => {
    renderPopover({ isNameTaken: (name) => name === 'className' });

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'className' },
    });

    expect(
      screen.getByText('An option named "className" already exists'),
    ).toBeDefined();
    expect(screen.getByRole('button', { name: 'Create' })).toHaveProperty(
      'disabled',
      true,
    );
  });

  test('enables Create once a valid, non-duplicate name is entered', () => {
    renderPopover();

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'newOption' },
    });

    expect(screen.getByRole('button', { name: 'Create' })).toHaveProperty(
      'disabled',
      false,
    );
  });
});

describe('AddOptionPopover create', () => {
  test('clicking Create calls onCreate with the trimmed name and selected container', () => {
    const onCreate = mock((): void => {});
    renderPopover({ onCreate });

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: '  newOption  ' },
    });
    fireEvent.change(screen.getByLabelText('Category'), {
      target: { value: 'cat-0' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create' }));

    expect(onCreate).toHaveBeenCalledWith('newOption', 'cat-0');
  });

  test('pressing Enter in the name field submits the same way', () => {
    const onCreate = mock((): void => {});
    renderPopover({ onCreate });

    const nameInput = screen.getByLabelText('Name');
    fireEvent.change(nameInput, { target: { value: 'newOption' } });
    fireEvent.keyDown(nameInput, { key: 'Enter' });

    expect(onCreate).toHaveBeenCalledWith('newOption', 'ungrouped');
  });

  test('Enter does not submit while the name is invalid', () => {
    const onCreate = mock((): void => {});
    renderPopover({ onCreate });

    const nameInput = screen.getByLabelText('Name');
    fireEvent.keyDown(nameInput, { key: 'Enter' });

    expect(onCreate).not.toHaveBeenCalled();
  });

  test('a non-Enter key in the name field does not submit', () => {
    const onCreate = mock((): void => {});
    renderPopover({ onCreate });

    const nameInput = screen.getByLabelText('Name');
    fireEvent.change(nameInput, { target: { value: 'newOption' } });
    fireEvent.keyDown(nameInput, { key: 'a' });

    expect(onCreate).not.toHaveBeenCalled();
  });
});

describe('AddOptionPopover Escape-close: not implemented on this component', () => {
  test('pressing Escape inside the popover does not call onCreate, remove itself from the DOM, or invoke any callback the component owns (there is no Escape handler here — closing on Escape is orchestrated by the parent, OptionsTab, via a document-level keydown listener that toggles the isAddOptionPopoverOpen state; AddOptionPopover itself only owns Tab-trapping)', () => {
    const onCreate = mock((): void => {});
    renderPopover({ onCreate });

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });

    expect(onCreate).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: 'Add option' })).toBeDefined();
  });
});

describe('AddOptionPopover Tab-trap', () => {
  test('Tab from the Create button wraps focus back to the Name field', () => {
    renderPopover();

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'newOption' },
    });
    const createButton = screen.getByRole('button', { name: 'Create' });
    act(() => {
      createButton.focus();
    });

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Tab' });

    expect(document.activeElement).toBe(screen.getByLabelText('Name'));
  });

  test('Shift+Tab from the Name field wraps focus to the Create button', () => {
    renderPopover();

    const nameInput = screen.getByLabelText('Name');
    fireEvent.change(nameInput, { target: { value: 'newOption' } });
    nameInput.focus();

    fireEvent.keyDown(screen.getByRole('dialog'), {
      key: 'Tab',
      shiftKey: true,
    });

    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Create' }),
    );
  });
});
