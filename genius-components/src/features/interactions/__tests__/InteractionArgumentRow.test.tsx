import { afterEach, describe, expect, mock, test } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import type { Interaction } from '@/shared';
import { InteractionArgumentRow } from '../InteractionArgumentRow';

const buildInteraction = (
  overrides: Partial<Interaction> = {},
): Interaction => ({
  arguments: [{ option: 'first', type: 'string' }],
  description: '',
  function: '',
  label: '',
  name: 'runAction',
  options: [{ info: '', label: '', meta: { type: '' }, name: 'first' }],
  type: 'NATIVE',
  version: '1.0',
  ...overrides,
});

afterEach(() => {
  cleanup();
});

describe('InteractionArgumentRow drag handle and numbering', () => {
  test('exposes a position-based labeled drag handle and argument number', () => {
    render(
      <InteractionArgumentRow
        index={0}
        interaction={buildInteraction()}
        onChange={() => {}}
        onRemove={() => {}}
        rowId="row-1"
      />,
    );

    expect(screen.getByLabelText('Drag argument 1')).toBeDefined();
    expect(screen.getByText('Argument 1')).toBeDefined();
  });
});

describe('InteractionArgumentRow type field', () => {
  test('editing the type commits via updateArgumentField', () => {
    const onChange = mock<(next: Interaction) => void>(() => {});
    render(
      <InteractionArgumentRow
        index={0}
        interaction={buildInteraction()}
        onChange={onChange}
        onRemove={() => {}}
        rowId="row-1"
      />,
    );

    const typeInput = screen.getByDisplayValue('string');
    fireEvent.change(typeInput, { target: { value: 'number' } });

    expect(onChange).toHaveBeenCalledTimes(1);
    const [result] = onChange.mock.calls[0];
    expect(result.arguments[0].type).toBe('number');
  });
});

describe('InteractionArgumentRow option select', () => {
  test('lists the interaction options and selects an existing one via updateArgumentField', () => {
    const onChange = mock<(next: Interaction) => void>(() => {});
    render(
      <InteractionArgumentRow
        index={0}
        interaction={buildInteraction({
          options: [
            { info: '', label: '', meta: { type: '' }, name: 'first' },
            { info: '', label: '', meta: { type: '' }, name: 'second' },
          ],
        })}
        onChange={onChange}
        onRemove={() => {}}
        rowId="row-1"
      />,
    );

    const select = screen.getByDisplayValue('first');
    fireEvent.change(select, { target: { value: 'second' } });

    expect(onChange).toHaveBeenCalledTimes(1);
    const [result] = onChange.mock.calls[0];
    expect(result.arguments[0].option).toBe('second');
  });

  test('shows a missing-option warning and an extra option for a dangling reference', () => {
    render(
      <InteractionArgumentRow
        index={0}
        interaction={buildInteraction({
          arguments: [{ option: 'ghost', type: 'string' }],
          options: [],
        })}
        onChange={() => {}}
        onRemove={() => {}}
        rowId="row-1"
      />,
    );

    expect(screen.getByText('This option no longer exists.')).toBeDefined();
    expect(screen.getByText('ghost (missing)')).toBeDefined();
  });

  test('does not show a missing-option warning when the argument has no option set', () => {
    render(
      <InteractionArgumentRow
        index={0}
        interaction={buildInteraction({
          arguments: [{ option: '', type: 'string' }],
          options: [],
        })}
        onChange={() => {}}
        onRemove={() => {}}
        rowId="row-1"
      />,
    );

    expect(screen.queryByText('This option no longer exists.')).toBeNull();
  });
});

describe('InteractionArgumentRow remove button', () => {
  test('clicking Remove calls onRemove', () => {
    const onRemove = mock(() => {});
    render(
      <InteractionArgumentRow
        index={0}
        interaction={buildInteraction()}
        onChange={() => {}}
        onRemove={onRemove}
        rowId="row-1"
      />,
    );

    fireEvent.click(screen.getByText('Remove'));

    expect(onRemove).toHaveBeenCalledTimes(1);
  });
});
