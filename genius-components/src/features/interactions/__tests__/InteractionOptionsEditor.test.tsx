import type { ReactElement, ReactNode } from 'react';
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

import type { Interaction, InteractionOption } from '@/shared';
import type { InteractionUpdater } from '../interactionModel';

interface CapturedDndHandlers {
  onDragEnd?: (event: DragEndEvent) => void;
}

let capturedHandlers: CapturedDndHandlers | null = null;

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

mock.module('@dnd-kit/core', () => ({
  ...dndKitCore,
  DndContext: StubDndContext,
}));

// eslint-disable-next-line no-restricted-syntax -- must load after mock.module registers the DndContext stub, which a hoisted static import would bypass; happy-dom has no layout geometry, so the pointer/collision pipeline is bypassed in favor of driving InteractionOptionsEditor's own onDragEnd handler directly
const { InteractionOptionsEditor } = await import(
  '../InteractionOptionsEditor'
);

afterEach(() => {
  cleanup();
  capturedHandlers = null;
});

afterAll(() => {
  mock.module('@dnd-kit/core', () => dndKitCore);
});

const buildOption = (
  overrides: Partial<InteractionOption> = {},
): InteractionOption => ({
  info: '',
  label: '',
  meta: { type: '' },
  name: 'option',
  ...overrides,
});

const buildInteraction = (
  overrides: Partial<Interaction> = {},
): Interaction => ({
  arguments: [],
  description: '',
  function: '() => {}',
  label: 'Run Action',
  name: 'runAction',
  options: [
    buildOption({ name: 'first' }),
    buildOption({ name: 'second' }),
    buildOption({ name: 'third' }),
  ],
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

const buildNoOverDragEndEvent = (activeId: string): DragEndEvent => ({
  active: buildActive(activeId),
  activatorEvent: new Event('pointerup'),
  collisions: null,
  delta: { x: 0, y: 0 },
  over: null,
});

describe('InteractionOptionsEditor add option', () => {
  test('clicking Add option appends a uniquely-named option', () => {
    const interaction = buildInteraction();
    const onChange = mock<(apply: InteractionUpdater) => void>(() => {});
    render(
      <InteractionOptionsEditor
        interaction={interaction}
        onChange={onChange}
      />,
    );

    fireEvent.click(screen.getByText('+ Add option'));

    expect(onChange).toHaveBeenCalledTimes(1);
    const [apply] = onChange.mock.calls[0];
    const result = apply(interaction);
    expect(result.options.map((option) => option.name)).toEqual([
      'first',
      'second',
      'third',
      'newOption',
    ]);
  });
});

describe('InteractionOptionsEditor drag handles', () => {
  test('each option row exposes a labeled drag handle button', () => {
    render(
      <InteractionOptionsEditor
        interaction={buildInteraction()}
        onChange={() => {}}
      />,
    );

    expect(screen.getByLabelText('Drag first')).toBeDefined();
    expect(screen.getByLabelText('Drag second')).toBeDefined();
    expect(screen.getByLabelText('Drag third')).toBeDefined();
  });

  test('keyboard-sensor pick-up/move/drop (Space, ArrowDown, Space) does not commit a reorder under happy-dom', async () => {
    const onChange = mock<(apply: InteractionUpdater) => void>(() => {});
    render(
      <InteractionOptionsEditor
        interaction={buildInteraction()}
        onChange={onChange}
      />,
    );

    const handle = screen.getByLabelText('Drag first');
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

describe('InteractionOptionsEditor dnd-kit pointer pipeline', () => {
  test('reordering an option commits the new option order via onChange', () => {
    const onChange = mock<(apply: InteractionUpdater) => void>(() => {});
    const interaction = buildInteraction();
    render(
      <InteractionOptionsEditor
        interaction={interaction}
        onChange={onChange}
      />,
    );

    act(() =>
      capturedHandlers?.onDragEnd?.(buildDragEndEvent('third', 'first')),
    );

    expect(onChange).toHaveBeenCalledTimes(1);
    const [apply] = onChange.mock.calls[0];
    const result = apply(interaction);
    expect(result.options.map((option) => option.name)).toEqual([
      'third',
      'first',
      'second',
    ]);
  });

  test('dropping an option back onto itself commits nothing', () => {
    const onChange = mock<(apply: InteractionUpdater) => void>(() => {});
    render(
      <InteractionOptionsEditor
        interaction={buildInteraction()}
        onChange={onChange}
      />,
    );

    act(() =>
      capturedHandlers?.onDragEnd?.(buildDragEndEvent('first', 'first')),
    );

    expect(onChange).not.toHaveBeenCalled();
  });

  test('a drag end event with no over target commits nothing', () => {
    const onChange = mock<(apply: InteractionUpdater) => void>(() => {});
    render(
      <InteractionOptionsEditor
        interaction={buildInteraction()}
        onChange={onChange}
      />,
    );

    act(() => capturedHandlers?.onDragEnd?.(buildNoOverDragEndEvent('first')));

    expect(onChange).not.toHaveBeenCalled();
  });

  test('dragging an unknown id commits nothing (indexOf guard)', () => {
    const onChange = mock<(apply: InteractionUpdater) => void>(() => {});
    render(
      <InteractionOptionsEditor
        interaction={buildInteraction()}
        onChange={onChange}
      />,
    );

    act(() =>
      capturedHandlers?.onDragEnd?.(buildDragEndEvent('missing', 'first')),
    );

    expect(onChange).not.toHaveBeenCalled();
  });
});
