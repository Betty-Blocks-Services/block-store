import { afterEach, describe, expect, mock, test } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import type { ChangeHunk, RevertTarget } from '@/lib/changes';
import { ChangeHunkNode } from '../ChangeHunkNode';

const revertTarget: RevertTarget = {
  fieldKey: 'jsx',
  hunkEndOpIndex: 2,
  hunkStartOpIndex: 0,
  kind: 'code-hunk',
};

const buildHunk = (overrides: Partial<ChangeHunk> = {}): ChangeHunk => ({
  delta: { added: 1, removed: 0 },
  id: 'hunk-1',
  kind: 'added',
  location: { fieldKey: 'jsx', tab: 'code' },
  revertTarget,
  snippet: 'return <div />;',
  summary: 'Line 4',
  ...overrides,
});

afterEach(() => {
  cleanup();
});

describe('ChangeHunkNode: row rendering', () => {
  test('renders the kind glyph, summary, and snippet, and jumps to the diff on row click', () => {
    const onOpenCodeDiff = mock(() => {});
    const onRevertTarget = mock(() => {});
    const hunk = buildHunk({ revealLine: 4 });

    render(
      <ChangeHunkNode
        hunk={hunk}
        mode="ai-proposal"
        onOpenCodeDiff={onOpenCodeDiff}
        onRevertTarget={onRevertTarget}
      />,
    );

    expect(screen.getByText('Line 4')).toBeDefined();
    expect(screen.getByText('return <div />;')).toBeDefined();

    fireEvent.click(screen.getByTitle('Open in Code-tab diff'));

    expect(onOpenCodeDiff).toHaveBeenCalledTimes(1);
    expect(onOpenCodeDiff).toHaveBeenCalledWith(hunk.location, 4);
  });

  test('shows a parse-error badge when the hunk has an error, and hides it otherwise', () => {
    const { rerender } = render(
      <ChangeHunkNode
        hunk={buildHunk({ hasError: true })}
        mode="ai-proposal"
        onOpenCodeDiff={mock(() => {})}
        onRevertTarget={mock(() => {})}
      />,
    );

    expect(screen.getByTitle('Parse error')).toBeDefined();

    rerender(
      <ChangeHunkNode
        hunk={buildHunk({ hasError: false })}
        mode="ai-proposal"
        onOpenCodeDiff={mock(() => {})}
        onRevertTarget={mock(() => {})}
      />,
    );

    expect(screen.queryByTitle('Parse error')).toBeNull();
  });
});

describe('ChangeHunkNode: delta formatting', () => {
  test('shows only the added count when nothing was removed', () => {
    render(
      <ChangeHunkNode
        hunk={buildHunk({ delta: { added: 3, removed: 0 } })}
        mode="ai-proposal"
        onOpenCodeDiff={mock(() => {})}
        onRevertTarget={mock(() => {})}
      />,
    );

    expect(screen.getByText('+3')).toBeDefined();
  });

  test('shows only the removed count when nothing was added', () => {
    render(
      <ChangeHunkNode
        hunk={buildHunk({ delta: { added: 0, removed: 5 } })}
        mode="ai-proposal"
        onOpenCodeDiff={mock(() => {})}
        onRevertTarget={mock(() => {})}
      />,
    );

    expect(screen.getByText('-5')).toBeDefined();
  });

  test('shows both counts when the hunk both added and removed lines', () => {
    render(
      <ChangeHunkNode
        hunk={buildHunk({ delta: { added: 2, removed: 1 } })}
        mode="ai-proposal"
        onOpenCodeDiff={mock(() => {})}
        onRevertTarget={mock(() => {})}
      />,
    );

    expect(screen.getByText('+2/-1')).toBeDefined();
  });
});

describe('ChangeHunkNode: open-in-diff button', () => {
  test('clicking the dedicated open-diff button jumps to the diff without reverting, and stops the row click from double-firing', () => {
    const onOpenCodeDiff = mock(() => {});
    const onRevertTarget = mock(() => {});
    const hunk = buildHunk();

    render(
      <ChangeHunkNode
        hunk={hunk}
        mode="manual"
        onOpenCodeDiff={onOpenCodeDiff}
        onRevertTarget={onRevertTarget}
      />,
    );

    fireEvent.click(screen.getByTitle('Open in Code-tab diff'));

    expect(onOpenCodeDiff).toHaveBeenCalledTimes(1);
    expect(onRevertTarget).not.toHaveBeenCalled();
  });
});

describe('ChangeHunkNode: revert action', () => {
  test('hides the revert button in ai-proposal mode', () => {
    render(
      <ChangeHunkNode
        hunk={buildHunk()}
        mode="ai-proposal"
        onOpenCodeDiff={mock(() => {})}
        onRevertTarget={mock(() => {})}
      />,
    );

    expect(screen.queryByTitle('Revert this hunk')).toBeNull();
  });

  test('shows the revert button in manual mode and reverts just that hunk without opening the diff', () => {
    const onOpenCodeDiff = mock(() => {});
    const onRevertTarget = mock(() => {});
    const hunk = buildHunk();

    render(
      <ChangeHunkNode
        hunk={hunk}
        mode="manual"
        onOpenCodeDiff={onOpenCodeDiff}
        onRevertTarget={onRevertTarget}
      />,
    );

    fireEvent.click(screen.getByTitle('Revert this hunk'));

    expect(onRevertTarget).toHaveBeenCalledTimes(1);
    expect(onRevertTarget).toHaveBeenCalledWith(revertTarget);
    expect(onOpenCodeDiff).not.toHaveBeenCalled();
  });
});
