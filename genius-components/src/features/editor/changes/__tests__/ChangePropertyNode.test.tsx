import { afterEach, describe, expect, mock, test } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import type { ChangeProperty, RevertTarget } from '@/lib/changes';
import { ChangePropertyNode } from '../ChangePropertyNode';

const revertTarget: RevertTarget = { fieldKey: 'displayName', kind: 'field' };

const buildProperty = (
  overrides: Partial<ChangeProperty> = {},
): ChangeProperty => ({
  id: 'displayName',
  kind: 'modified',
  label: 'displayName',
  location: { fieldKey: 'displayName', tab: 'metadata' },
  next: 'Submit',
  previous: 'Click me',
  revertTarget,
  ...overrides,
});

afterEach(() => {
  cleanup();
});

describe('ChangePropertyNode: before/after rendering', () => {
  test('renders both the previous and next values with an arrow between them', () => {
    render(
      <ChangePropertyNode
        mode="ai-proposal"
        onJump={mock(() => {})}
        onRevertTarget={mock(() => {})}
        property={buildProperty()}
      />,
    );

    expect(screen.getByText('Click me')).toBeDefined();
    expect(screen.getByText('Submit')).toBeDefined();
    expect(screen.getByText('→')).toBeDefined();
  });

  test('renders only the previous value, without an arrow, for a removed property', () => {
    render(
      <ChangePropertyNode
        mode="ai-proposal"
        onJump={mock(() => {})}
        onRevertTarget={mock(() => {})}
        property={buildProperty({ kind: 'removed', next: undefined })}
      />,
    );

    expect(screen.getByText('Click me')).toBeDefined();
    expect(screen.queryByText('→')).toBeNull();
  });

  test('renders only the next value, without an arrow, for an added property', () => {
    render(
      <ChangePropertyNode
        mode="ai-proposal"
        onJump={mock(() => {})}
        onRevertTarget={mock(() => {})}
        property={buildProperty({ kind: 'added', previous: undefined })}
      />,
    );

    expect(screen.getByText('Submit')).toBeDefined();
    expect(screen.queryByText('→')).toBeNull();
  });

  test('renders no before/after block when neither value is defined', () => {
    const { container } = render(
      <ChangePropertyNode
        mode="ai-proposal"
        onJump={mock(() => {})}
        onRevertTarget={mock(() => {})}
        property={buildProperty({ next: undefined, previous: undefined })}
      />,
    );

    expect(screen.queryByText('→')).toBeNull();
    expect(container.textContent).toBe('~displayName');
  });
});

describe('ChangePropertyNode: row activation', () => {
  test('clicking the row jumps to the property location', () => {
    const onJump = mock(() => {});
    const property = buildProperty();

    render(
      <ChangePropertyNode
        mode="ai-proposal"
        onJump={onJump}
        onRevertTarget={mock(() => {})}
        property={property}
      />,
    );

    fireEvent.click(screen.getByRole('button'));

    expect(onJump).toHaveBeenCalledTimes(1);
    expect(onJump).toHaveBeenCalledWith(property.location);
  });
});

describe('ChangePropertyNode: revert action', () => {
  test('hides the revert button in ai-proposal mode', () => {
    render(
      <ChangePropertyNode
        mode="ai-proposal"
        onJump={mock(() => {})}
        onRevertTarget={mock(() => {})}
        property={buildProperty()}
      />,
    );

    expect(screen.queryByTitle('Revert this property')).toBeNull();
  });

  test('hides the revert button in manual mode when canRevert is false', () => {
    render(
      <ChangePropertyNode
        canRevert={false}
        mode="manual"
        onJump={mock(() => {})}
        onRevertTarget={mock(() => {})}
        property={buildProperty()}
      />,
    );

    expect(screen.queryByTitle('Revert this property')).toBeNull();
  });

  test('hides the revert button in manual mode when the property has no revertTarget', () => {
    render(
      <ChangePropertyNode
        mode="manual"
        onJump={mock(() => {})}
        onRevertTarget={mock(() => {})}
        property={buildProperty({ revertTarget: undefined })}
      />,
    );

    expect(screen.queryByTitle('Revert this property')).toBeNull();
  });

  test('reverts just that property in manual mode without jumping to its location', () => {
    const onJump = mock(() => {});
    const onRevertTarget = mock(() => {});

    render(
      <ChangePropertyNode
        mode="manual"
        onJump={onJump}
        onRevertTarget={onRevertTarget}
        property={buildProperty()}
      />,
    );

    fireEvent.click(screen.getByTitle('Revert this property'));

    expect(onRevertTarget).toHaveBeenCalledTimes(1);
    expect(onRevertTarget).toHaveBeenCalledWith(revertTarget);
    expect(onJump).not.toHaveBeenCalled();
  });
});
