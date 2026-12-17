import type { ComponentType, ReactElement } from 'react';
import { afterEach, describe, expect, jest, test } from 'bun:test';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import type { EditorProps } from '@monaco-editor/react';

import { FIELD_WRITE_DEBOUNCE_MS, flushPendingFieldWrites } from '@/lib/fields';
import { MonacoLeafProvider } from '@/lib/monaco';
import type {
  NormalizedOptions,
  OptionObject,
  OptionsContainer,
} from '@/lib/options/normalizedOptions';
import { OptionDetailForm } from '../OptionDetailForm';

interface StubMonacoEditorProps {
  onChange: (value: string | undefined) => void;
}

let latestAdvancedOnChange: ((value: string | undefined) => void) | null = null;

const StubMonacoEditor = ((props: StubMonacoEditorProps) => {
  latestAdvancedOnChange = props.onChange;
  return null;
}) as ComponentType<EditorProps>;

const withMonaco = (children: ReactElement): ReactElement => (
  <MonacoLeafProvider value={{ MonacoEditor: StubMonacoEditor }}>
    {children}
  </MonacoLeafProvider>
);

afterEach(() => {
  cleanup();
  latestAdvancedOnChange = null;
});

const noop = (): void => {};

type UpdateOption = (
  id: string,
  apply: (current: OptionObject) => OptionObject,
) => void;

interface OnUpdateSpy {
  getCurrent: () => OptionObject;
  onUpdate: UpdateOption;
}

const createOnUpdateSpy = (initial: OptionObject): OnUpdateSpy => {
  let current = initial;
  const onUpdate: UpdateOption = (_id, apply) => {
    current = apply(current);
  };

  return { getCurrent: () => current, onUpdate };
};

const buildLayout = (
  option: OptionObject,
  others: OptionObject[] = [],
): NormalizedOptions => {
  const entries: [string, OptionObject][] = [
    ['className', option],
    ...others.map((other, index): [string, OptionObject] => [
      `other-${index}`,
      other,
    ]),
  ];

  return {
    containers: [
      {
        id: 'ungrouped',
        isUngrouped: true,
        label: 'Ungrouped',
        memberIds: entries.map(([id]) => id),
      },
    ],
    optionsById: new Map(entries),
    paramOrder: entries.map(([id]) => id),
  };
};

const renderOptionDetailForm = (
  option: OptionObject,
  onUpdate: UpdateOption,
  pendingFocusField: 'label' | 'name' | null = null,
  onFocusHandled: () => void = noop,
  others: OptionObject[] = [],
) =>
  render(
    withMonaco(
      <OptionDetailForm
        layout={buildLayout(option, others)}
        onFocusHandled={onFocusHandled}
        onMoveToContainer={noop}
        onRemoveOption={noop}
        onReorderPosition={noop}
        onUpdate={onUpdate}
        option={option}
        optionId="className"
        pendingFocusField={pendingFocusField}
        warningMessages={[]}
      />,
    ),
  );

const rerenderOptionDetailForm = (
  rerender: (element: ReactElement) => void,
  option: OptionObject,
  onUpdate: UpdateOption,
  pendingFocusField: 'label' | 'name' | null = null,
  onFocusHandled: () => void = noop,
  others: OptionObject[] = [],
): void =>
  rerender(
    withMonaco(
      <OptionDetailForm
        layout={buildLayout(option, others)}
        onFocusHandled={onFocusHandled}
        onMoveToContainer={noop}
        onRemoveOption={noop}
        onReorderPosition={noop}
        onUpdate={onUpdate}
        option={option}
        optionId="className"
        pendingFocusField={pendingFocusField}
        warningMessages={[]}
      />,
    ),
  );

describe('OptionDetailForm external revert resync', () => {
  test('Label input resyncs to the reverted value after an external prop change (no selection change)', () => {
    const original: OptionObject = {
      label: 'className label',
      name: 'className',
      type: 'string',
    };

    const { getCurrent, onUpdate } = createOnUpdateSpy(original);

    const { rerender } = renderOptionDetailForm(original, onUpdate);

    expect(screen.getByLabelText('Label')).toHaveProperty(
      'value',
      'className label',
    );

    fireEvent.change(screen.getByLabelText('Label'), {
      target: { value: 'aa' },
    });
    fireEvent.blur(screen.getByLabelText('Label'));

    rerenderOptionDetailForm(rerender, getCurrent(), onUpdate);

    expect(screen.getByLabelText('Label')).toHaveProperty('value', 'aa');

    const reverted: OptionObject = { ...original };

    rerenderOptionDetailForm(rerender, reverted, onUpdate);

    expect(screen.getByLabelText('Label')).toHaveProperty(
      'value',
      'className label',
    );
  });

  test('Name input (uncommitted draft) resyncs to the reverted value after an external prop change (no selection change)', () => {
    const original: OptionObject = {
      label: 'className label',
      name: 'className',
      type: 'string',
    };

    const { rerender } = renderOptionDetailForm(original, noop);

    expect(screen.getByLabelText('Name')).toHaveProperty('value', 'className');

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'classNameEdited' },
    });

    expect(screen.getByLabelText('Name')).toHaveProperty(
      'value',
      'classNameEdited',
    );

    const reverted: OptionObject = { ...original, name: 'revertedName' };

    rerenderOptionDetailForm(rerender, reverted, noop);

    expect(screen.getByLabelText('Name')).toHaveProperty(
      'value',
      'revertedName',
    );
  });

  test('Position input resyncs to the reverted position after an external member-order change (no rename)', () => {
    const option: OptionObject = {
      label: 'className label',
      name: 'className',
      type: 'string',
    };
    const sibling: OptionObject = { name: 'sibling', type: 'string' };

    const layout: NormalizedOptions = {
      containers: [
        {
          id: 'ungrouped',
          isUngrouped: true,
          label: 'Ungrouped',
          memberIds: ['className', 'sibling'],
        },
      ],
      optionsById: new Map([
        ['className', option],
        ['sibling', sibling],
      ]),
      paramOrder: ['className', 'sibling'],
    };

    const { rerender } = render(
      withMonaco(
        <OptionDetailForm
          layout={layout}
          onFocusHandled={noop}
          onMoveToContainer={noop}
          onRemoveOption={noop}
          onReorderPosition={noop}
          onUpdate={noop}
          option={option}
          optionId="className"
          pendingFocusField={null}
          warningMessages={[]}
        />,
      ),
    );

    expect(screen.getByLabelText('Position within category')).toHaveProperty(
      'value',
      '1',
    );

    const reorderedLayout: NormalizedOptions = {
      ...layout,
      containers: [
        {
          ...layout.containers[0],
          memberIds: ['sibling', 'className'],
        },
      ],
    };

    rerender(
      withMonaco(
        <OptionDetailForm
          layout={reorderedLayout}
          onFocusHandled={noop}
          onMoveToContainer={noop}
          onRemoveOption={noop}
          onReorderPosition={noop}
          onUpdate={noop}
          option={option}
          optionId="className"
          pendingFocusField={null}
          warningMessages={[]}
        />,
      ),
    );

    expect(screen.getByLabelText('Position within category')).toHaveProperty(
      'value',
      '2',
    );
  });
});

describe('OptionDetailForm auto-focus contract', () => {
  const option: OptionObject = {
    label: 'className label',
    name: 'className',
    type: 'string',
  };

  test('does not focus the Label input on initial mount when nothing is pending', () => {
    renderOptionDetailForm(option, noop);

    expect(document.activeElement).not.toBe(screen.getByLabelText('Label'));
    expect(document.activeElement).not.toBe(screen.getByLabelText('Name'));
  });

  test('does not steal focus when re-rendered for a plain selection change', () => {
    const { rerender } = renderOptionDetailForm(option, noop);

    screen.getByLabelText('Name').focus();

    const otherOption: OptionObject = {
      label: 'other label',
      name: 'other',
      type: 'string',
    };

    rerenderOptionDetailForm(rerender, otherOption, noop);

    expect(document.activeElement).not.toBe(screen.getByLabelText('Label'));
  });

  test('focuses and selects the Name input when pendingFocusField is "name", then reports it handled', () => {
    let handledCount = 0;
    const handleFocusHandled = (): void => {
      handledCount += 1;
    };

    renderOptionDetailForm(option, noop, 'name', handleFocusHandled);

    expect(document.activeElement).toBe(screen.getByLabelText('Name'));
    expect(handledCount).toBe(1);
  });

  test('focuses and selects the Label input when pendingFocusField is "label", then reports it handled', () => {
    let handledCount = 0;
    const handleFocusHandled = (): void => {
      handledCount += 1;
    };

    renderOptionDetailForm(option, noop, 'label', handleFocusHandled);

    expect(document.activeElement).toBe(screen.getByLabelText('Label'));
    expect(handledCount).toBe(1);
  });
});

describe('OptionDetailForm name commit', () => {
  const option: OptionObject = {
    label: 'className label',
    name: 'className',
    type: 'string',
  };

  test('does not call onUpdate on blur when the name draft is unchanged', () => {
    let calls = 0;
    const handleUpdate: UpdateOption = () => {
      calls += 1;
    };

    renderOptionDetailForm(option, handleUpdate);

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'className' },
    });
    fireEvent.blur(screen.getByLabelText('Name'));

    expect(calls).toBe(0);
  });

  test('does not call onUpdate on blur when the name collides with another option, and marks the field invalid', () => {
    let calls = 0;
    const handleUpdate: UpdateOption = () => {
      calls += 1;
    };

    renderOptionDetailForm(option, handleUpdate, null, noop, [
      { name: 'taken', type: 'string' },
    ]);

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'taken' },
    });

    expect(screen.getByLabelText('Name').getAttribute('aria-invalid')).toBe(
      'true',
    );

    fireEvent.blur(screen.getByLabelText('Name'));

    expect(calls).toBe(0);
  });

  test('commits the renamed value onBlur when the draft is a free, changed name', () => {
    const { getCurrent, onUpdate } = createOnUpdateSpy(option);

    renderOptionDetailForm(option, onUpdate);

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'renamed' },
    });
    fireEvent.blur(screen.getByLabelText('Name'));

    expect(getCurrent()).toEqual({
      label: 'className label',
      name: 'renamed',
      type: 'string',
    });
  });

  test('commits the renamed value on Enter and blurs the field', () => {
    const { getCurrent, onUpdate } = createOnUpdateSpy(option);

    renderOptionDetailForm(option, onUpdate);

    const nameInput = screen.getByLabelText('Name');
    fireEvent.change(nameInput, { target: { value: 'renamedViaEnter' } });
    fireEvent.keyDown(nameInput, { key: 'Enter' });

    expect(getCurrent()).toEqual({
      label: 'className label',
      name: 'renamedViaEnter',
      type: 'string',
    });
    expect(document.activeElement).not.toBe(nameInput);
  });

  test('does not commit on non-Enter keys', () => {
    let calls = 0;
    const handleUpdate: UpdateOption = () => {
      calls += 1;
    };

    renderOptionDetailForm(option, handleUpdate);

    const nameInput = screen.getByLabelText('Name');
    fireEvent.change(nameInput, { target: { value: 'ignored' } });
    fireEvent.keyDown(nameInput, { key: 'Escape' });

    expect(calls).toBe(0);
  });
});

describe('OptionDetailForm field edits', () => {
  const option: OptionObject = {
    description: 'original description',
    label: 'className label',
    name: 'className',
    type: 'string',
  };

  test('commits a description change', () => {
    const { getCurrent, onUpdate } = createOnUpdateSpy(option);

    renderOptionDetailForm(option, onUpdate);

    const descriptionInput = screen.getByPlaceholderText(
      'Describe what this option does…',
    );
    fireEvent.change(descriptionInput, {
      target: { value: 'new description' },
    });
    fireEvent.blur(descriptionInput);

    expect(getCurrent()).toEqual({
      description: 'new description',
      label: 'className label',
      name: 'className',
      type: 'string',
    });
  });

  test('commits a type change', () => {
    const { getCurrent, onUpdate } = createOnUpdateSpy(option);

    renderOptionDetailForm(option, onUpdate);

    fireEvent.change(screen.getByLabelText('Type'), {
      target: { value: 'boolean' },
    });
    fireEvent.blur(screen.getByLabelText('Type'));

    expect(getCurrent()).toEqual({
      description: 'original description',
      label: 'className label',
      name: 'className',
      type: 'boolean',
    });
  });

  test('two fields debounced in the same window both land — no clobbering on the shared option object', () => {
    const { getCurrent, onUpdate } = createOnUpdateSpy(option);

    renderOptionDetailForm(option, onUpdate);

    jest.useFakeTimers();

    fireEvent.change(screen.getByLabelText('Label'), {
      target: { value: 'new label' },
    });
    fireEvent.change(
      screen.getByPlaceholderText('Describe what this option does…'),
      { target: { value: 'new description' } },
    );

    act(() => {
      jest.advanceTimersByTime(FIELD_WRITE_DEBOUNCE_MS);
    });

    jest.useRealTimers();

    expect(getCurrent()).toEqual({
      description: 'new description',
      label: 'new label',
      name: 'className',
      type: 'string',
    });
  });

  test('flushPendingFieldWrites (keyboard save) commits two pending fields without clobbering each other', () => {
    const { getCurrent, onUpdate } = createOnUpdateSpy(option);

    renderOptionDetailForm(option, onUpdate);

    fireEvent.change(screen.getByLabelText('Label'), {
      target: { value: 'new label' },
    });
    fireEvent.change(screen.getByLabelText('Type'), {
      target: { value: 'boolean' },
    });

    act(() => {
      flushPendingFieldWrites();
    });

    expect(getCurrent()).toEqual({
      description: 'original description',
      label: 'new label',
      name: 'className',
      type: 'boolean',
    });
  });

  test('commits as an updater that resolves against whatever current option the caller supplies, not a stale snapshot', () => {
    let latestApply: ((current: OptionObject) => OptionObject) | undefined;
    const handleUpdate: UpdateOption = (_id, apply) => {
      latestApply = apply;
    };

    renderOptionDetailForm(option, handleUpdate);

    fireEvent.change(screen.getByLabelText('Type'), {
      target: { value: 'boolean' },
    });
    fireEvent.blur(screen.getByLabelText('Type'));

    if (!latestApply) {
      throw new Error('expected onUpdate to have been called');
    }

    const freshCurrent: OptionObject = {
      ...option,
      label: 'externally revised label',
    };
    const result = latestApply(freshCurrent);

    expect(result.label).toBe('externally revised label');
    expect(result.type).toBe('boolean');
  });

  test('calls onMoveToContainer with the selected container id when Category changes', () => {
    const secondContainer: OptionsContainer = {
      id: 'group-two',
      isUngrouped: false,
      label: 'Group Two',
      memberIds: [],
    };

    const layout: NormalizedOptions = {
      containers: [
        {
          id: 'ungrouped',
          isUngrouped: true,
          label: 'Ungrouped',
          memberIds: ['className'],
        },
        secondContainer,
      ],
      optionsById: new Map([['className', option]]),
      paramOrder: ['className'],
    };

    let moved: [string, string] | undefined;
    const handleMoveToContainer = (id: string, containerId: string): void => {
      moved = [id, containerId];
    };

    render(
      withMonaco(
        <OptionDetailForm
          layout={layout}
          onFocusHandled={noop}
          onMoveToContainer={handleMoveToContainer}
          onRemoveOption={noop}
          onReorderPosition={noop}
          onUpdate={noop}
          option={option}
          optionId="className"
          pendingFocusField={null}
          warningMessages={[]}
        />,
      ),
    );

    fireEvent.change(screen.getByLabelText('Category'), {
      target: { value: 'group-two' },
    });

    expect(moved).toEqual(['className', 'group-two']);
  });

  test('calls onRemoveOption with the option id when Remove option is clicked', () => {
    let removed: string | undefined;
    const handleRemove = (id: string): void => {
      removed = id;
    };

    render(
      withMonaco(
        <OptionDetailForm
          layout={buildLayout(option)}
          onFocusHandled={noop}
          onMoveToContainer={noop}
          onRemoveOption={handleRemove}
          onReorderPosition={noop}
          onUpdate={noop}
          option={option}
          optionId="className"
          pendingFocusField={null}
          warningMessages={[]}
        />,
      ),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Remove option' }));

    expect(removed).toBe('className');
  });

  test('invokes handleAdvancedChange when the advanced editor reports a change', () => {
    const { getCurrent, onUpdate } = createOnUpdateSpy(option);

    renderOptionDetailForm(option, onUpdate);

    jest.useFakeTimers();
    act(() => {
      latestAdvancedOnChange?.(JSON.stringify({ replaced: true }));
    });
    act(() => {
      jest.advanceTimersByTime(300);
    });
    jest.useRealTimers();

    expect(getCurrent()).toEqual({
      description: 'original description',
      label: 'className label',
      name: 'className',
      replaced: true,
      type: 'string',
    });
  });
});

describe('OptionDetailForm position commit', () => {
  const buildTwoMemberLayout = (option: OptionObject): NormalizedOptions => ({
    containers: [
      {
        id: 'ungrouped',
        isUngrouped: true,
        label: 'Ungrouped',
        memberIds: ['className', 'sibling'],
      },
    ],
    optionsById: new Map([
      ['className', option],
      ['sibling', { name: 'sibling', type: 'string' }],
    ]),
    paramOrder: ['className', 'sibling'],
  });

  const option: OptionObject = {
    label: 'className label',
    name: 'className',
    type: 'string',
  };

  test('resets the draft to the current position on blur when the input is not a number', () => {
    let calls = 0;
    const handleReorder = (): void => {
      calls += 1;
    };

    render(
      withMonaco(
        <OptionDetailForm
          layout={buildTwoMemberLayout(option)}
          onFocusHandled={noop}
          onMoveToContainer={noop}
          onRemoveOption={noop}
          onReorderPosition={handleReorder}
          onUpdate={noop}
          option={option}
          optionId="className"
          pendingFocusField={null}
          warningMessages={[]}
        />,
      ),
    );

    const positionInput = screen.getByLabelText('Position within category');
    fireEvent.change(positionInput, { target: { value: 'abc' } });
    fireEvent.blur(positionInput);

    expect(calls).toBe(0);
    expect(positionInput).toHaveProperty('value', '1');
  });

  test('resets the draft without reordering when the clamped position equals the current position', () => {
    let calls = 0;
    const handleReorder = (): void => {
      calls += 1;
    };

    render(
      withMonaco(
        <OptionDetailForm
          layout={buildTwoMemberLayout(option)}
          onFocusHandled={noop}
          onMoveToContainer={noop}
          onRemoveOption={noop}
          onReorderPosition={handleReorder}
          onUpdate={noop}
          option={option}
          optionId="className"
          pendingFocusField={null}
          warningMessages={[]}
        />,
      ),
    );

    const positionInput = screen.getByLabelText('Position within category');
    fireEvent.change(positionInput, { target: { value: '0' } });
    fireEvent.blur(positionInput);

    expect(calls).toBe(0);
    expect(positionInput).toHaveProperty('value', '1');
  });

  test('reorders to the clamped target index on blur when the position genuinely changes', () => {
    let reordered: [string, number] | undefined;
    const handleReorder = (id: string, targetIndex: number): void => {
      reordered = [id, targetIndex];
    };

    render(
      withMonaco(
        <OptionDetailForm
          layout={buildTwoMemberLayout(option)}
          onFocusHandled={noop}
          onMoveToContainer={noop}
          onRemoveOption={noop}
          onReorderPosition={handleReorder}
          onUpdate={noop}
          option={option}
          optionId="className"
          pendingFocusField={null}
          warningMessages={[]}
        />,
      ),
    );

    const positionInput = screen.getByLabelText('Position within category');
    fireEvent.change(positionInput, { target: { value: '2' } });
    fireEvent.blur(positionInput);

    expect(reordered).toEqual(['className', 1]);
  });

  test('reorders on Enter and blurs the field', () => {
    let reordered: [string, number] | undefined;
    const handleReorder = (id: string, targetIndex: number): void => {
      reordered = [id, targetIndex];
    };

    render(
      withMonaco(
        <OptionDetailForm
          layout={buildTwoMemberLayout(option)}
          onFocusHandled={noop}
          onMoveToContainer={noop}
          onRemoveOption={noop}
          onReorderPosition={handleReorder}
          onUpdate={noop}
          option={option}
          optionId="className"
          pendingFocusField={null}
          warningMessages={[]}
        />,
      ),
    );

    const positionInput = screen.getByLabelText('Position within category');
    fireEvent.change(positionInput, { target: { value: '2' } });
    fireEvent.keyDown(positionInput, { key: 'Enter' });

    expect(reordered).toEqual(['className', 1]);
    expect(document.activeElement).not.toBe(positionInput);
  });

  test('does not reorder on non-Enter keys', () => {
    let calls = 0;
    const handleReorder = (): void => {
      calls += 1;
    };

    render(
      withMonaco(
        <OptionDetailForm
          layout={buildTwoMemberLayout(option)}
          onFocusHandled={noop}
          onMoveToContainer={noop}
          onRemoveOption={noop}
          onReorderPosition={handleReorder}
          onUpdate={noop}
          option={option}
          optionId="className"
          pendingFocusField={null}
          warningMessages={[]}
        />,
      ),
    );

    const positionInput = screen.getByLabelText('Position within category');
    fireEvent.change(positionInput, { target: { value: '2' } });
    fireEvent.keyDown(positionInput, { key: 'Escape' });

    expect(calls).toBe(0);
  });
});
