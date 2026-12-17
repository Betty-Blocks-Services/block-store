import type { ReactElement, ReactNode } from 'react';
import { afterAll, afterEach, describe, expect, mock, test } from 'bun:test';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import type {
  Active,
  ClientRect,
  CollisionDetection,
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
  DroppableContainer,
  Over,
} from '@dnd-kit/core';
import * as dndKitCore from '@dnd-kit/core';

import {
  normalize,
  UNGROUPED_CONTAINER_ID,
  type NormalizedOptions,
} from '@/lib/options/normalizedOptions';

interface CapturedDndHandlers {
  collisionDetection?: CollisionDetection;
  onDragCancel?: () => void;
  onDragEnd?: (event: DragEndEvent) => void;
  onDragOver?: (event: DragOverEvent) => void;
  onDragStart?: (event: DragStartEvent) => void;
}

let capturedHandlers: CapturedDndHandlers | null = null;

interface StubDndContextProps extends CapturedDndHandlers {
  children?: ReactNode;
}

const StubDndContext = ({
  children,
  collisionDetection,
  onDragCancel,
  onDragEnd,
  onDragOver,
  onDragStart,
}: StubDndContextProps): ReactElement => {
  capturedHandlers = {
    collisionDetection,
    onDragCancel,
    onDragEnd,
    onDragOver,
    onDragStart,
  };
  return <>{children}</>;
};

const StubDragOverlay = ({
  children,
}: {
  children?: ReactNode;
}): ReactElement => <>{children}</>;

mock.module('@dnd-kit/core', () => ({
  ...dndKitCore,
  DndContext: StubDndContext,
  DragOverlay: StubDragOverlay,
}));

// eslint-disable-next-line no-restricted-syntax -- must load after mock.module registers the DndContext/DragOverlay stubs, which a hoisted static import would bypass; happy-dom has no layout geometry, so the pointer/collision pipeline is bypassed in favor of driving OptionsOutline's own onDragStart/onDragOver/onDragEnd handlers directly
const { OptionsOutline } = await import('../OptionsOutline');

afterEach(() => {
  cleanup();
});

afterAll(() => {
  mock.module('@dnd-kit/core', () => dndKitCore);
});

const buildLayout = (): NormalizedOptions => {
  const layout = normalize(
    JSON.stringify([
      { name: 'label', type: 'variable' },
      { name: 'icon', type: 'string' },
      { name: 'disabled', type: 'boolean' },
    ]),
    JSON.stringify([
      { label: 'Behavior', members: ['disabled'] },
      { label: 'Advanced', members: [] },
    ]),
  );

  if (!layout) {
    throw new Error('expected a valid layout');
  }

  return layout;
};

const buildTwoEmptyCategoriesLayout = (): NormalizedOptions => {
  const layout = normalize(
    JSON.stringify([{ name: 'label', type: 'variable' }]),
    JSON.stringify([
      { label: 'Advanced', members: [] },
      { label: 'Extra', members: [] },
    ]),
  );

  if (!layout) {
    throw new Error('expected a valid layout');
  }

  return layout;
};

const noop = (): void => {};

interface RenderOverrides {
  collapsedKeys?: Set<string>;
  layout?: NormalizedOptions;
  onCommitNormalized?: (next: NormalizedOptions) => void;
  onSelect?: (id: string) => void;
  onToggleCollapse?: (key: string) => void;
  selectedId?: string | null;
}

const renderOutline = ({
  collapsedKeys = new Set(),
  layout = buildLayout(),
  onCommitNormalized = noop,
  onSelect = noop,
  onToggleCollapse = noop,
  selectedId = null,
}: RenderOverrides = {}) =>
  render(
    <OptionsOutline
      collapsedKeys={collapsedKeys}
      layout={layout}
      namingLabel={null}
      onAddOption={noop}
      onCommitCategoryName={noop}
      onCommitNormalized={onCommitNormalized}
      onRemoveCategory={noop}
      onSelect={onSelect}
      onToggleCollapse={onToggleCollapse}
      selectedId={selectedId}
      warnedNames={new Set()}
    />,
  );

describe('OptionsOutline rendering', () => {
  test('renders the named category and the ungrouped container with their member options', () => {
    renderOutline();

    expect(screen.getByText('Behavior')).toBeDefined();
    expect(screen.getByText('Ungrouped')).toBeDefined();

    const behaviorSection = screen.getByText('Behavior').closest('div');
    if (!behaviorSection) throw new Error('expected a Behavior section');
    expect(
      within(behaviorSection.parentElement as HTMLElement).getByText(
        'disabled',
      ),
    ).toBeDefined();

    expect(screen.getByText('label')).toBeDefined();
    expect(screen.getByText('icon')).toBeDefined();
  });

  test('shows each option row with its type chip', () => {
    renderOutline();

    const labelRow = screen.getByText('label').closest('div');
    expect(labelRow?.textContent).toContain('variable');
  });

  test('shows a warning StatusDot for options flagged in warnedNames', () => {
    render(
      <OptionsOutline
        collapsedKeys={new Set()}
        layout={buildLayout()}
        namingLabel={null}
        onAddOption={noop}
        onCommitCategoryName={noop}
        onCommitNormalized={noop}
        onRemoveCategory={noop}
        onSelect={noop}
        onToggleCollapse={noop}
        selectedId={null}
        warnedNames={new Set(['icon'])}
      />,
    );

    expect(screen.getByRole('img', { name: 'Has warnings' })).toBeDefined();
  });
});

describe('OptionsOutline selection', () => {
  test('clicking an option row calls onSelect with its id', () => {
    const onSelect = mock((): void => {});
    renderOutline({ onSelect });

    fireEvent.click(screen.getByText('label'));

    expect(onSelect).toHaveBeenCalledWith('opt-0');
  });
});

describe('OptionsOutline collapse toggle', () => {
  test('clicking a category header calls onToggleCollapse with the category label', () => {
    const onToggleCollapse = mock((): void => {});
    renderOutline({ onToggleCollapse });

    const toggle = screen.getByText('Behavior').closest('button');
    if (!toggle) throw new Error('expected a category toggle button');
    fireEvent.click(toggle);

    expect(onToggleCollapse).toHaveBeenCalledWith('Behavior');
  });

  test('clicking the Ungrouped header calls onToggleCollapse with UNGROUPED_CONTAINER_ID', () => {
    const onToggleCollapse = mock((): void => {});
    renderOutline({ onToggleCollapse });

    const toggle = screen.getByText('Ungrouped').closest('button');
    if (!toggle) throw new Error('expected an Ungrouped toggle button');
    fireEvent.click(toggle);

    expect(onToggleCollapse).toHaveBeenCalledWith(UNGROUPED_CONTAINER_ID);
  });

  test('dragging a category keeps a non-dragged expanded category body rendered', () => {
    renderOutline();

    act(() => capturedHandlers?.onDragStart?.(buildDragStartEvent('cat-1')));

    expect(screen.getByText('disabled')).toBeDefined();
  });

  test('a collapsed category hides its member rows but keeps its header', () => {
    const { rerender } = renderOutline();
    expect(screen.getByText('disabled')).toBeDefined();

    rerender(
      <OptionsOutline
        collapsedKeys={new Set(['Behavior'])}
        layout={buildLayout()}
        namingLabel={null}
        onAddOption={noop}
        onCommitCategoryName={noop}
        onCommitNormalized={noop}
        onRemoveCategory={noop}
        onSelect={noop}
        onToggleCollapse={noop}
        selectedId={null}
        warnedNames={new Set()}
      />,
    );

    expect(screen.getByText('Behavior')).toBeDefined();
    expect(screen.queryByText('disabled')).toBeNull();
  });

  test('the Ungrouped container collapses via the same key contract (UNGROUPED_CONTAINER_ID)', () => {
    const { rerender } = renderOutline();
    expect(screen.getByText('label')).toBeDefined();

    rerender(
      <OptionsOutline
        collapsedKeys={new Set([UNGROUPED_CONTAINER_ID])}
        layout={buildLayout()}
        namingLabel={null}
        onAddOption={noop}
        onCommitCategoryName={noop}
        onCommitNormalized={noop}
        onRemoveCategory={noop}
        onSelect={noop}
        onToggleCollapse={noop}
        selectedId={null}
        warnedNames={new Set()}
      />,
    );

    expect(screen.queryByText('label')).toBeNull();
  });
});

describe('OptionsOutline rename wiring', () => {
  test('committing a category rename calls onCommitCategoryName with the previous and next label', () => {
    const onCommitCategoryName = mock((): void => {});
    render(
      <OptionsOutline
        collapsedKeys={new Set()}
        layout={buildLayout()}
        namingLabel="Behavior"
        onAddOption={noop}
        onCommitCategoryName={onCommitCategoryName}
        onCommitNormalized={noop}
        onRemoveCategory={noop}
        onSelect={noop}
        onToggleCollapse={noop}
        selectedId={null}
        warnedNames={new Set()}
      />,
    );

    const input = screen.getByPlaceholderText('Category name');
    fireEvent.change(input, { target: { value: 'Renamed' } });
    fireEvent.blur(input);

    expect(onCommitCategoryName).toHaveBeenCalledWith('Behavior', 'Renamed');
  });
});

describe('OptionsOutline drag handles: sortable roles/aria contract', () => {
  test('each option row exposes a labeled drag handle button', () => {
    renderOutline();

    expect(screen.getByLabelText('Drag label')).toBeDefined();
    expect(screen.getByLabelText('Drag icon')).toBeDefined();
    expect(screen.getByLabelText('Drag disabled')).toBeDefined();
  });

  test('the category exposes a labeled drag handle button', () => {
    renderOutline();

    expect(screen.getByLabelText('Drag category Behavior')).toBeDefined();
  });

  test('keyboard-sensor pick-up/move/drop (Space, ArrowDown, Space) on an option handle does not commit a reorder under happy-dom', async () => {
    const onCommitNormalized = mock<(next: NormalizedOptions) => void>(
      () => {},
    );
    render(
      <OptionsOutline
        collapsedKeys={new Set()}
        layout={buildLayout()}
        namingLabel={null}
        onAddOption={noop}
        onCommitCategoryName={noop}
        onCommitNormalized={onCommitNormalized}
        onRemoveCategory={noop}
        onSelect={noop}
        onToggleCollapse={noop}
        selectedId={null}
        warnedNames={new Set()}
      />,
    );

    const handle = screen.getByLabelText('Drag label');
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

    expect(onCommitNormalized).not.toHaveBeenCalled();
  });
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

const buildDragStartEvent = (activeId: string): DragStartEvent => ({
  active: buildActive(activeId),
  activatorEvent: new Event('pointerdown'),
});

const buildDragOverEvent = (
  activeId: string,
  overId: string,
): DragOverEvent => ({
  active: buildActive(activeId),
  activatorEvent: new Event('pointermove'),
  collisions: null,
  delta: { x: 0, y: 0 },
  over: buildOver(overId),
});

const buildDragEndEvent = (activeId: string, overId: string): DragEndEvent => ({
  active: buildActive(activeId),
  activatorEvent: new Event('pointerup'),
  collisions: null,
  delta: { x: 0, y: 0 },
  over: buildOver(overId),
});

const buildClientRect = (top: number, left: number): ClientRect => ({
  bottom: top,
  height: 0,
  left,
  right: left,
  top,
  width: 0,
});

const buildDroppableContainer = (id: string): DroppableContainer => ({
  data: { current: undefined },
  disabled: false,
  id,
  key: id,
  node: { current: null },
  rect: { current: null },
});

const buildCollisionArgs = (
  activeId: string,
  droppableContainers: DroppableContainer[],
  droppableRects: Map<string, ClientRect> = new Map(),
): Parameters<CollisionDetection>[0] => ({
  active: buildActive(activeId),
  collisionRect: buildClientRect(0, 0),
  droppableContainers,
  droppableRects,
  pointerCoordinates: null,
});

const findContainerByLabel = (normalized: NormalizedOptions, label: string) => {
  const container = normalized.containers.find(
    (entry) => entry.label === label,
  );
  if (!container) throw new Error(`expected a "${label}" container`);
  return container;
};

describe('OptionsOutline dnd-kit pointer pipeline', () => {
  test('reordering an option within its container commits a reordered payload', () => {
    const onCommitNormalized = mock<(next: NormalizedOptions) => void>(
      () => {},
    );
    renderOutline({ onCommitNormalized });

    act(() =>
      capturedHandlers?.onDragStart?.(buildDragStartEvent('opt:opt-1')),
    );
    act(() =>
      capturedHandlers?.onDragOver?.(
        buildDragOverEvent('opt:opt-1', 'opt:opt-0'),
      ),
    );
    act(() =>
      capturedHandlers?.onDragEnd?.(
        buildDragEndEvent('opt:opt-1', 'opt:opt-0'),
      ),
    );

    expect(onCommitNormalized).toHaveBeenCalledTimes(1);
    const [result] = onCommitNormalized.mock.calls[0];
    expect(result.paramOrder).toEqual(['opt-1', 'opt-0', 'opt-2']);
  });

  test('dragging an option into the Ungrouped container re-indexes it there and empties its source category', () => {
    const onCommitNormalized = mock<(next: NormalizedOptions) => void>(
      () => {},
    );
    renderOutline({ onCommitNormalized });

    act(() =>
      capturedHandlers?.onDragStart?.(buildDragStartEvent('opt:opt-2')),
    );
    act(() =>
      capturedHandlers?.onDragOver?.(
        buildDragOverEvent('opt:opt-2', UNGROUPED_CONTAINER_ID),
      ),
    );
    act(() =>
      capturedHandlers?.onDragEnd?.(
        buildDragEndEvent('opt:opt-2', UNGROUPED_CONTAINER_ID),
      ),
    );

    expect(onCommitNormalized).toHaveBeenCalledTimes(1);
    const [result] = onCommitNormalized.mock.calls[0];
    expect(findContainerByLabel(result, 'Behavior').memberIds).toEqual([]);
    const namedMemberIds = result.containers
      .filter((container) => !container.isUngrouped)
      .flatMap((container) => container.memberIds);
    expect(namedMemberIds).not.toContain('opt-2');
    expect(result.paramOrder).toContain('opt-2');
  });

  test('dragging an option into another named category re-indexes it there and empties its source category', () => {
    const onCommitNormalized = mock<(next: NormalizedOptions) => void>(
      () => {},
    );
    renderOutline({ onCommitNormalized });

    act(() =>
      capturedHandlers?.onDragStart?.(buildDragStartEvent('opt:opt-2')),
    );
    act(() =>
      capturedHandlers?.onDragOver?.(buildDragOverEvent('opt:opt-2', 'cat-1')),
    );
    act(() =>
      capturedHandlers?.onDragEnd?.(buildDragEndEvent('opt:opt-2', 'cat-1')),
    );

    expect(onCommitNormalized).toHaveBeenCalledTimes(1);
    const [result] = onCommitNormalized.mock.calls[0];
    expect(findContainerByLabel(result, 'Behavior').memberIds).toEqual([]);
    expect(findContainerByLabel(result, 'Advanced').memberIds).toEqual([
      'opt-2',
    ]);
  });

  test('reordering a category commits the new category order', () => {
    const onCommitNormalized = mock<(next: NormalizedOptions) => void>(
      () => {},
    );
    renderOutline({ onCommitNormalized });

    act(() => capturedHandlers?.onDragStart?.(buildDragStartEvent('cat-0')));
    act(() =>
      capturedHandlers?.onDragOver?.(buildDragOverEvent('cat-0', 'cat-1')),
    );
    act(() =>
      capturedHandlers?.onDragEnd?.(buildDragEndEvent('cat-0', 'cat-1')),
    );

    expect(onCommitNormalized).toHaveBeenCalledTimes(1);
    const [result] = onCommitNormalized.mock.calls[0];
    expect(result.containers.map((container) => container.label)).toEqual([
      'Advanced',
      'Behavior',
      'Ungrouped',
    ]);
  });

  test('reordering two empty categories commits the new order (regression: empty-vs-empty swap was a silent no-op)', () => {
    const onCommitNormalized = mock<(next: NormalizedOptions) => void>(
      () => {},
    );
    renderOutline({
      layout: buildTwoEmptyCategoriesLayout(),
      onCommitNormalized,
    });

    act(() => capturedHandlers?.onDragStart?.(buildDragStartEvent('cat-0')));
    act(() =>
      capturedHandlers?.onDragOver?.(buildDragOverEvent('cat-0', 'cat-1')),
    );
    act(() =>
      capturedHandlers?.onDragEnd?.(buildDragEndEvent('cat-0', 'cat-1')),
    );

    expect(onCommitNormalized).toHaveBeenCalledTimes(1);
    const [result] = onCommitNormalized.mock.calls[0];
    expect(result.containers.map((container) => container.label)).toEqual([
      'Extra',
      'Advanced',
      'Ungrouped',
    ]);
  });

  test('dropping a category with no recognizable label commits nothing (unknown-label guard)', () => {
    const onCommitNormalized = mock<(next: NormalizedOptions) => void>(
      () => {},
    );
    renderOutline({ onCommitNormalized });

    act(() => capturedHandlers?.onDragStart?.(buildDragStartEvent('cat-404')));
    act(() =>
      capturedHandlers?.onDragEnd?.(buildDragEndEvent('cat-404', 'cat-1')),
    );

    expect(onCommitNormalized).not.toHaveBeenCalled();
  });

  test('dropping the Ungrouped container as if it were a reorderable category commits nothing (index<0 guard)', () => {
    const onCommitNormalized = mock<(next: NormalizedOptions) => void>(
      () => {},
    );
    renderOutline({ onCommitNormalized });

    act(() =>
      capturedHandlers?.onDragStart?.(
        buildDragStartEvent(UNGROUPED_CONTAINER_ID),
      ),
    );
    act(() =>
      capturedHandlers?.onDragEnd?.(
        buildDragEndEvent(UNGROUPED_CONTAINER_ID, 'cat-1'),
      ),
    );

    expect(onCommitNormalized).not.toHaveBeenCalled();
  });

  test('dropping an option back in its original position commits nothing (!isSameNormalized guard)', () => {
    const onCommitNormalized = mock<(next: NormalizedOptions) => void>(
      () => {},
    );
    renderOutline({ onCommitNormalized });

    act(() =>
      capturedHandlers?.onDragStart?.(buildDragStartEvent('opt:opt-2')),
    );
    act(() =>
      capturedHandlers?.onDragOver?.(buildDragOverEvent('opt:opt-2', 'cat-0')),
    );
    act(() =>
      capturedHandlers?.onDragEnd?.(buildDragEndEvent('opt:opt-2', 'cat-0')),
    );

    expect(onCommitNormalized).not.toHaveBeenCalled();
  });

  test('hovering an option over an unresolvable target is a no-op (resolveOverTarget null guard)', () => {
    const onCommitNormalized = mock<(next: NormalizedOptions) => void>(
      () => {},
    );
    renderOutline({ onCommitNormalized });

    act(() =>
      capturedHandlers?.onDragStart?.(buildDragStartEvent('opt:opt-2')),
    );
    act(() =>
      capturedHandlers?.onDragOver?.(
        buildDragOverEvent('opt:opt-2', 'cat-404'),
      ),
    );
    act(() =>
      capturedHandlers?.onDragEnd?.(buildDragEndEvent('opt:opt-2', 'cat-404')),
    );

    expect(onCommitNormalized).not.toHaveBeenCalled();
  });

  test('hovering an option over itself is a no-op (fromIndex===target.index guard)', () => {
    const onCommitNormalized = mock<(next: NormalizedOptions) => void>(
      () => {},
    );
    renderOutline({ onCommitNormalized });

    act(() =>
      capturedHandlers?.onDragStart?.(buildDragStartEvent('opt:opt-2')),
    );
    act(() =>
      capturedHandlers?.onDragOver?.(
        buildDragOverEvent('opt:opt-2', 'opt:opt-2'),
      ),
    );
    act(() =>
      capturedHandlers?.onDragEnd?.(
        buildDragEndEvent('opt:opt-2', 'opt:opt-2'),
      ),
    );

    expect(onCommitNormalized).not.toHaveBeenCalled();
  });

  test('hovering a category over itself is a no-op (activeId===overId guard)', () => {
    const onCommitNormalized = mock<(next: NormalizedOptions) => void>(
      () => {},
    );
    renderOutline({ onCommitNormalized });

    act(() => capturedHandlers?.onDragStart?.(buildDragStartEvent('cat-0')));
    act(() =>
      capturedHandlers?.onDragOver?.(buildDragOverEvent('cat-0', 'cat-0')),
    );
    act(() =>
      capturedHandlers?.onDragEnd?.(buildDragEndEvent('cat-0', 'cat-0')),
    );

    expect(onCommitNormalized).not.toHaveBeenCalled();
  });

  test('a dragOver event with no over target is a no-op (!over guard)', () => {
    const onCommitNormalized = mock<(next: NormalizedOptions) => void>(
      () => {},
    );
    renderOutline({ onCommitNormalized });

    act(() =>
      capturedHandlers?.onDragStart?.(buildDragStartEvent('opt:opt-2')),
    );
    act(() =>
      capturedHandlers?.onDragOver?.({
        active: buildActive('opt:opt-2'),
        activatorEvent: new Event('pointermove'),
        collisions: null,
        delta: { x: 0, y: 0 },
        over: null,
      }),
    );
    act(() =>
      capturedHandlers?.onDragEnd?.(buildDragEndEvent('opt:opt-2', 'cat-0')),
    );

    expect(onCommitNormalized).not.toHaveBeenCalled();
  });

  test('cancelling a drag resets the active id and drag preview (onDragCancel)', () => {
    const { container } = renderOutline();

    act(() =>
      capturedHandlers?.onDragStart?.(buildDragStartEvent('opt:opt-2')),
    );
    expect(container.querySelector('.shadow-drag')).not.toBeNull();

    act(() => capturedHandlers?.onDragCancel?.());

    expect(container.querySelector('.shadow-drag')).toBeNull();
  });

  test('shows the dragged option (name and type chip) in the drag overlay while dragging', () => {
    const { container } = renderOutline();

    act(() =>
      capturedHandlers?.onDragStart?.(buildDragStartEvent('opt:opt-2')),
    );

    const overlay = container.querySelector('.shadow-drag');
    if (!overlay) throw new Error('expected a drag overlay to render');
    expect(within(overlay as HTMLElement).getByText('disabled')).toBeDefined();
    expect(within(overlay as HTMLElement).getByText('boolean')).toBeDefined();
  });

  test('shows the dragged category (label and member count) in the drag overlay while dragging', () => {
    const { container } = renderOutline();

    act(() => capturedHandlers?.onDragStart?.(buildDragStartEvent('cat-0')));

    const overlay = container.querySelector('.shadow-drag');
    if (!overlay) throw new Error('expected a drag overlay to render');
    expect(within(overlay as HTMLElement).getByText('Behavior')).toBeDefined();
    expect(within(overlay as HTMLElement).getByText('1')).toBeDefined();
  });
});

describe('OptionsOutline collision detection', () => {
  test('routes option drags through closestCorners', () => {
    renderOutline();

    const detect = capturedHandlers?.collisionDetection;
    if (!detect) throw new Error('expected collisionDetection to be captured');

    const containers = [
      buildDroppableContainer('opt:opt-0'),
      buildDroppableContainer('opt:opt-1'),
    ];
    const droppableRects = new Map([
      ['opt:opt-0', buildClientRect(0, 0)],
      ['opt:opt-1', buildClientRect(100, 0)],
    ]);

    const result = detect(
      buildCollisionArgs('opt:opt-2', containers, droppableRects),
    );

    expect(result.map((collision) => collision.id)).toEqual([
      'opt:opt-0',
      'opt:opt-1',
    ]);
  });

  test('restricts category drags to closestCenter against category droppables, excluding Ungrouped', () => {
    renderOutline();

    const detect = capturedHandlers?.collisionDetection;
    if (!detect) throw new Error('expected collisionDetection to be captured');

    const containers = [
      buildDroppableContainer('cat-0'),
      buildDroppableContainer('cat-1'),
      buildDroppableContainer(UNGROUPED_CONTAINER_ID),
    ];
    const droppableRects = new Map([
      ['cat-0', buildClientRect(0, 0)],
      ['cat-1', buildClientRect(100, 0)],
      [UNGROUPED_CONTAINER_ID, buildClientRect(200, 0)],
    ]);

    const result = detect(
      buildCollisionArgs('cat-0', containers, droppableRects),
    );

    expect(result.map((collision) => collision.id)).toEqual(['cat-0', 'cat-1']);
  });
});
