import { useState, type ReactElement, type ReactNode } from 'react';
import { afterAll, afterEach, describe, expect, mock, test } from 'bun:test';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import type { Active, DragEndEvent, Over } from '@dnd-kit/core';
import * as dndKitCore from '@dnd-kit/core';
import * as dndKitSortable from '@dnd-kit/sortable';

import type { Interaction } from '@/shared';

type SortableContextProps = Parameters<
  typeof dndKitSortable.SortableContext
>[0];

const RealSortableContext = dndKitSortable.SortableContext;

interface CapturedDndHandlers {
  onDragEnd?: (event: DragEndEvent) => void;
}

let capturedHandlers: CapturedDndHandlers | null = null;
let capturedItems: string[] = [];

interface StubDndContextProps extends CapturedDndHandlers {
  children?: ReactNode;
}

const StubDndContext = ({
  children,
  onDragEnd,
}: StubDndContextProps): ReactElement => {
  capturedHandlers = { onDragEnd };
  return <>{children}</>;
};

const StubSortableContext = (props: SortableContextProps): ReactElement => {
  capturedItems = props.items.map((item) =>
    typeof item === 'object' ? String(item.id) : String(item),
  );
  return <RealSortableContext {...props} />;
};

mock.module('@dnd-kit/core', () => ({
  ...dndKitCore,
  DndContext: StubDndContext,
}));

mock.module('@dnd-kit/sortable', () => ({
  ...dndKitSortable,
  SortableContext: StubSortableContext,
}));

// eslint-disable-next-line no-restricted-syntax -- must load after mock.module registers the DndContext/SortableContext stubs, which a hoisted static import would bypass; happy-dom has no layout geometry, so the pointer/collision pipeline is bypassed in favor of driving InteractionArgumentsEditor's own onDragEnd handler directly, and capturing SortableContext's real generated row ids (crypto.randomUUID() is not injectable) so drag events can reference them
const { InteractionArgumentsEditor } = await import(
  '../InteractionArgumentsEditor'
);

afterEach(() => {
  cleanup();
  capturedHandlers = null;
  capturedItems = [];
});

afterAll(() => {
  mock.module('@dnd-kit/core', () => dndKitCore);
  mock.module('@dnd-kit/sortable', () => dndKitSortable);
});

const buildInteraction = (
  overrides: Partial<Interaction> = {},
): Interaction => ({
  arguments: [
    { option: '', type: 'alpha' },
    { option: '', type: 'beta' },
  ],
  description: '',
  function: '() => {}',
  label: 'Run Action',
  name: 'runAction',
  options: [],
  type: 'NATIVE',
  version: '1.0',
  ...overrides,
});

const buildActive = (id: string): Active => ({
  data: { current: undefined },
  id,
  rect: { current: { initial: null, translated: null } },
});

const buildOver = (id: string): Over => ({
  data: { current: undefined },
  disabled: false,
  id,
  rect: { bottom: 0, height: 0, left: 0, right: 0, top: 0, width: 0 },
});

const buildDragEndEvent = (activeId: string, overId: string): DragEndEvent => ({
  active: buildActive(activeId),
  activatorEvent: new Event('pointerup'),
  collisions: null,
  delta: { x: 0, y: 0 },
  over: buildOver(overId),
});

const ControlledHarness = ({
  onChange,
}: {
  onChange: (next: Interaction) => void;
}): ReactElement => {
  const [interaction, setInteraction] = useState(buildInteraction());

  return (
    <InteractionArgumentsEditor
      interaction={interaction}
      onChange={(next) => {
        setInteraction(next);
        onChange(next);
      }}
    />
  );
};

const RevertHarness = ({
  onChange,
}: {
  onChange: (next: Interaction) => void;
}): ReactElement => {
  const [interaction, setInteraction] = useState(buildInteraction());

  const handleExternalRestore = (): void => {
    setInteraction(
      buildInteraction({
        arguments: [
          { option: '', type: 'alpha' },
          { option: '', type: 'beta' },
        ],
      }),
    );
  };

  return (
    <>
      <button onClick={handleExternalRestore} type="button">
        External restore
      </button>
      <InteractionArgumentsEditor
        interaction={interaction}
        onChange={(next) => {
          setInteraction(next);
          onChange(next);
        }}
      />
    </>
  );
};

describe('InteractionArgumentsEditor add argument', () => {
  test('clicking Add argument appends a new, empty argument row', () => {
    const onChange = mock<(next: Interaction) => void>(() => {});
    render(
      <InteractionArgumentsEditor
        interaction={buildInteraction()}
        onChange={onChange}
      />,
    );

    fireEvent.click(screen.getByText('+ Add argument'));

    expect(onChange).toHaveBeenCalledTimes(1);
    const [result] = onChange.mock.calls[0];
    expect(result.arguments).toEqual([
      { option: '', type: 'alpha' },
      { option: '', type: 'beta' },
      { option: '', type: '' },
    ]);
  });
});

describe('InteractionArgumentsEditor numbering', () => {
  test('numbers each argument row 1-based', () => {
    render(
      <InteractionArgumentsEditor
        interaction={buildInteraction()}
        onChange={() => {}}
      />,
    );

    expect(screen.getByText('Argument 1')).toBeDefined();
    expect(screen.getByText('Argument 2')).toBeDefined();
  });
});

describe('InteractionArgumentsEditor drag handles', () => {
  test('each argument row exposes a labeled, position-based drag handle button', () => {
    render(
      <InteractionArgumentsEditor
        interaction={buildInteraction()}
        onChange={() => {}}
      />,
    );

    expect(screen.getByLabelText('Drag argument 1')).toBeDefined();
    expect(screen.getByLabelText('Drag argument 2')).toBeDefined();
  });

  test('keyboard-sensor pick-up/move/drop (Space, ArrowDown, Space) does not commit a reorder under happy-dom', async () => {
    const onChange = mock<(next: Interaction) => void>(() => {});
    render(
      <InteractionArgumentsEditor
        interaction={buildInteraction()}
        onChange={onChange}
      />,
    );

    const handle = screen.getByLabelText('Drag argument 1');
    handle.focus();

    const pressAndFlush = async (key: string, code: string): Promise<void> => {
      await act(async () => {
        fireEvent.keyDown(handle, { code, key });
        await new Promise((resolve) => setTimeout(resolve, 0));
      });
    };

    await pressAndFlush(' ', 'Space');
    await pressAndFlush('ArrowDown', 'ArrowDown');
    await pressAndFlush(' ', 'Space');

    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('InteractionArgumentsEditor dnd-kit pointer pipeline', () => {
  test('reordering an argument commits the new argument order via onChange', () => {
    const onChange = mock<(next: Interaction) => void>(() => {});
    render(
      <InteractionArgumentsEditor
        interaction={buildInteraction()}
        onChange={onChange}
      />,
    );

    expect(capturedItems).toHaveLength(2);
    const [firstRowId, secondRowId] = capturedItems;

    act(() =>
      capturedHandlers?.onDragEnd?.(buildDragEndEvent(secondRowId, firstRowId)),
    );

    expect(onChange).toHaveBeenCalledTimes(1);
    const [result] = onChange.mock.calls[0];
    expect(result.arguments.map((argument) => argument.type)).toEqual([
      'beta',
      'alpha',
    ]);
  });

  test('dropping an argument back onto itself commits nothing', () => {
    const onChange = mock<(next: Interaction) => void>(() => {});
    render(
      <InteractionArgumentsEditor
        interaction={buildInteraction()}
        onChange={onChange}
      />,
    );

    const [firstRowId] = capturedItems;

    act(() =>
      capturedHandlers?.onDragEnd?.(buildDragEndEvent(firstRowId, firstRowId)),
    );

    expect(onChange).not.toHaveBeenCalled();
  });

  test('a drag end event with no over target commits nothing', () => {
    const onChange = mock<(next: Interaction) => void>(() => {});
    render(
      <InteractionArgumentsEditor
        interaction={buildInteraction()}
        onChange={onChange}
      />,
    );

    act(() =>
      capturedHandlers?.onDragEnd?.({
        active: buildActive(capturedItems[0]),
        activatorEvent: new Event('pointerup'),
        collisions: null,
        delta: { x: 0, y: 0 },
        over: null,
      }),
    );

    expect(onChange).not.toHaveBeenCalled();
  });

  test('reordering permutes the rowIds in lockstep with the arguments, preserving each row’s DOM identity across the move', () => {
    const onChange = mock<(next: Interaction) => void>(() => {});
    render(<ControlledHarness onChange={onChange} />);

    const alphaInputBefore = screen.getByDisplayValue('alpha');
    const [firstRowId, secondRowId] = capturedItems;

    act(() =>
      capturedHandlers?.onDragEnd?.(buildDragEndEvent(firstRowId, secondRowId)),
    );

    expect(onChange).toHaveBeenCalledTimes(1);
    const alphaInputAfter = screen.getByDisplayValue('alpha');
    expect(alphaInputAfter).toBe(alphaInputBefore);
  });

  test('reconciles rowIds when arguments are replaced externally without a remount (discard/revert repro): the restored row stays draggable', () => {
    const onChange = mock<(next: Interaction) => void>(() => {});
    render(<RevertHarness onChange={onChange} />);

    fireEvent.click(screen.getAllByText('Remove')[0]);
    expect(capturedItems).toHaveLength(1);

    fireEvent.click(screen.getByText('External restore'));

    expect(screen.getByLabelText('Drag argument 1')).toBeDefined();
    expect(screen.getByLabelText('Drag argument 2')).toBeDefined();
    expect(capturedItems).toHaveLength(2);

    const [firstRowId, secondRowId] = capturedItems;
    const callsBeforeDrag = onChange.mock.calls.length;

    act(() =>
      capturedHandlers?.onDragEnd?.(buildDragEndEvent(firstRowId, secondRowId)),
    );

    expect(onChange).toHaveBeenCalledTimes(callsBeforeDrag + 1);
    const [result] = onChange.mock.calls[onChange.mock.calls.length - 1];
    expect(result.arguments.map((argument) => argument.type)).toEqual([
      'beta',
      'alpha',
    ]);
  });
});
