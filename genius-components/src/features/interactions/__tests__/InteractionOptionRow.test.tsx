import { afterEach, describe, expect, jest, mock, test } from 'bun:test';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';

import { FIELD_WRITE_DEBOUNCE_MS } from '@/lib/fields';
import type { Interaction, InteractionOption } from '@/shared';
import type { InteractionUpdater } from '../interactionModel';
import { InteractionOptionRow } from '../InteractionOptionRow';

const buildOption = (
  overrides: Partial<InteractionOption> = {},
): InteractionOption => ({
  info: '',
  label: '',
  meta: { type: '' },
  name: 'first',
  ...overrides,
});

const buildInteraction = (
  overrides: Partial<Interaction> = {},
): Interaction => ({
  arguments: [],
  description: '',
  function: '',
  label: '',
  name: 'runAction',
  options: [buildOption({ name: 'first' }), buildOption({ name: 'second' })],
  type: 'NATIVE',
  version: '1.0',
  ...overrides,
});

interface OnChangeSpy {
  getCurrent: () => Interaction;
  onChange: (apply: InteractionUpdater) => void;
}

const createOnChangeSpy = (initial: Interaction): OnChangeSpy => {
  let current = initial;
  const onChange = mock<(apply: InteractionUpdater) => void>(
    (apply: InteractionUpdater) => {
      current = apply(current);
    },
  );

  return { getCurrent: () => current, onChange };
};

afterEach(() => {
  cleanup();
  jest.useRealTimers();
});

describe('InteractionOptionRow drag handle', () => {
  test('exposes a labeled drag handle', () => {
    render(
      <InteractionOptionRow
        interaction={buildInteraction()}
        onChange={() => {}}
        option={buildOption({ name: 'first' })}
      />,
    );

    expect(screen.getByLabelText('Drag first')).toBeDefined();
  });
});

describe('InteractionOptionRow name field', () => {
  test('committing a valid, unique name via blur renames the option', () => {
    const interaction = buildInteraction();
    const { getCurrent, onChange } = createOnChangeSpy(interaction);
    render(
      <InteractionOptionRow
        interaction={interaction}
        onChange={onChange}
        option={buildOption({ name: 'first' })}
      />,
    );

    const nameInput = screen.getByDisplayValue('first');
    fireEvent.change(nameInput, { target: { value: 'renamed' } });
    fireEvent.blur(nameInput);

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(getCurrent().options.map((option) => option.name)).toEqual([
      'renamed',
      'second',
    ]);
  });

  test('pressing Enter commits the name via blur', () => {
    const interaction = buildInteraction();
    const { onChange } = createOnChangeSpy(interaction);
    render(
      <InteractionOptionRow
        interaction={interaction}
        onChange={onChange}
        option={buildOption({ name: 'first' })}
      />,
    );

    const nameInput = screen.getByDisplayValue('first');
    nameInput.focus();
    fireEvent.change(nameInput, { target: { value: 'renamed' } });
    fireEvent.keyDown(nameInput, { key: 'Enter' });

    expect(onChange).toHaveBeenCalledTimes(1);
  });

  test('a no-op edit that resolves to the same trimmed name does not commit', () => {
    const interaction = buildInteraction();
    const { onChange } = createOnChangeSpy(interaction);
    render(
      <InteractionOptionRow
        interaction={interaction}
        onChange={onChange}
        option={buildOption({ name: 'first' })}
      />,
    );

    const nameInput = screen.getByDisplayValue('first');
    fireEvent.change(nameInput, { target: { value: '  first  ' } });
    fireEvent.blur(nameInput);

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByDisplayValue('first')).toBeDefined();
  });

  test('renaming to an already-taken name reverts the draft without committing', () => {
    const interaction = buildInteraction();
    const { onChange } = createOnChangeSpy(interaction);
    render(
      <InteractionOptionRow
        interaction={interaction}
        onChange={onChange}
        option={buildOption({ name: 'first' })}
      />,
    );

    const nameInput = screen.getByDisplayValue('first');
    fireEvent.change(nameInput, { target: { value: 'second' } });
    fireEvent.blur(nameInput);

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByDisplayValue('first')).toBeDefined();
  });
});

describe('InteractionOptionRow label/info fields', () => {
  test('editing the label commits via updateOptionField', () => {
    const interaction = buildInteraction();
    const { getCurrent, onChange } = createOnChangeSpy(interaction);
    render(
      <InteractionOptionRow
        interaction={interaction}
        onChange={onChange}
        option={buildOption({ name: 'first' })}
      />,
    );

    const labelWrapper = screen.getByText('Label').parentElement;
    if (!labelWrapper) throw new Error('label wrapper not found');
    const clickable = labelWrapper.querySelector('[class*="cursor-pointer"]');
    if (!clickable) throw new Error('clickable label field not found');
    fireEvent.click(clickable);

    const labelInput = labelWrapper.querySelector('input');
    if (!labelInput) throw new Error('label input not found after opening');
    fireEvent.change(labelInput, { target: { value: 'First option' } });
    fireEvent.blur(labelInput);

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(getCurrent().options[0].label).toBe('First option');
  });

  test('editing the info field commits via updateOptionField', () => {
    const interaction = buildInteraction();
    const { getCurrent, onChange } = createOnChangeSpy(interaction);
    render(
      <InteractionOptionRow
        interaction={interaction}
        onChange={onChange}
        option={buildOption({ name: 'first' })}
      />,
    );

    const infoWrapper = screen.getByText('Info').parentElement;
    if (!infoWrapper) throw new Error('info wrapper not found');
    const clickable = infoWrapper.querySelector('[class*="cursor-pointer"]');
    if (!clickable) throw new Error('clickable info field not found');
    fireEvent.click(clickable);

    const infoInput = infoWrapper.querySelector('input');
    if (!infoInput) throw new Error('info input not found after opening');
    fireEvent.change(infoInput, { target: { value: 'Some info' } });
    fireEvent.blur(infoInput);

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(getCurrent().options[0].info).toBe('Some info');
  });

  test('editing label then info within the same debounce window commits both edits (no clobbering)', () => {
    const interaction = buildInteraction();
    const { getCurrent, onChange } = createOnChangeSpy(interaction);
    render(
      <InteractionOptionRow
        interaction={interaction}
        onChange={onChange}
        option={buildOption({ name: 'first' })}
      />,
    );

    const labelWrapper = screen.getByText('Label').parentElement;
    if (!labelWrapper) throw new Error('label wrapper not found');
    fireEvent.click(
      labelWrapper.querySelector('[class*="cursor-pointer"]') as Element,
    );
    const labelInput = labelWrapper.querySelector('input');
    if (!labelInput) throw new Error('label input not found after opening');

    jest.useFakeTimers();
    fireEvent.change(labelInput, { target: { value: 'First option' } });

    const infoWrapper = screen.getByText('Info').parentElement;
    if (!infoWrapper) throw new Error('info wrapper not found');
    fireEvent.click(
      infoWrapper.querySelector('[class*="cursor-pointer"]') as Element,
    );
    const infoInput = infoWrapper.querySelector('input');
    if (!infoInput) throw new Error('info input not found after opening');
    fireEvent.change(infoInput, { target: { value: 'Some info' } });

    act(() => {
      jest.advanceTimersByTime(FIELD_WRITE_DEBOUNCE_MS);
    });

    expect(onChange).toHaveBeenCalledTimes(2);
    expect(getCurrent().options[0].label).toBe('First option');
    expect(getCurrent().options[0].info).toBe('Some info');
  });
});

describe('InteractionOptionRow type field', () => {
  test('editing the type field commits via updateOptionMetaType', () => {
    const interaction = buildInteraction();
    const { getCurrent, onChange } = createOnChangeSpy(interaction);
    render(
      <InteractionOptionRow
        interaction={interaction}
        onChange={onChange}
        option={buildOption({ name: 'first' })}
      />,
    );

    const typeInput = screen.getByDisplayValue('');
    fireEvent.change(typeInput, { target: { value: 'string' } });
    fireEvent.blur(typeInput);

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(getCurrent().options[0].meta.type).toBe('string');
  });

  test('commits the typed value after the debounce delay without a blur', () => {
    const interaction = buildInteraction();
    const { onChange } = createOnChangeSpy(interaction);
    render(
      <InteractionOptionRow
        interaction={interaction}
        onChange={onChange}
        option={buildOption({ name: 'first' })}
      />,
    );

    const typeInput = screen.getByDisplayValue('');

    jest.useFakeTimers();
    fireEvent.change(typeInput, { target: { value: 'string' } });

    expect(onChange).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(FIELD_WRITE_DEBOUNCE_MS);
    });

    expect(onChange).toHaveBeenCalledTimes(1);
  });

  test('commits as an updater that resolves against whatever current interaction the caller supplies, not a stale snapshot', () => {
    const interaction = buildInteraction();
    const onChange = mock<(apply: InteractionUpdater) => void>(() => {});
    render(
      <InteractionOptionRow
        interaction={interaction}
        onChange={onChange}
        option={buildOption({ name: 'first' })}
      />,
    );

    const typeInput = screen.getByDisplayValue('');
    fireEvent.change(typeInput, { target: { value: 'string' } });
    fireEvent.blur(typeInput);

    expect(onChange).toHaveBeenCalledTimes(1);
    const [apply] = onChange.mock.calls[0];

    const freshCurrent = buildInteraction({ label: 'Externally revised' });
    const result = apply(freshCurrent);

    expect(result.label).toBe('Externally revised');
    expect(result.options[0].meta.type).toBe('string');
  });
});

describe('InteractionOptionRow required checkbox', () => {
  test('toggling required commits via setOptionRequired', () => {
    const interaction = buildInteraction();
    const { getCurrent, onChange } = createOnChangeSpy(interaction);
    render(
      <InteractionOptionRow
        interaction={interaction}
        onChange={onChange}
        option={buildOption({ name: 'first' })}
      />,
    );

    const checkbox = screen.getByLabelText('Required');
    expect(checkbox).toHaveProperty('checked', false);

    fireEvent.click(checkbox);

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(getCurrent().options[0].meta.validations?.required).toBe(true);
  });

  test('reflects an already-required option as checked', () => {
    render(
      <InteractionOptionRow
        interaction={buildInteraction()}
        onChange={() => {}}
        option={buildOption({
          meta: { type: '', validations: { required: true } },
          name: 'first',
        })}
      />,
    );

    expect(screen.getByLabelText('Required')).toHaveProperty('checked', true);
  });
});

describe('InteractionOptionRow hidden checkbox', () => {
  test('toggling hidden commits via setOptionHidden', () => {
    const interaction = buildInteraction();
    const { getCurrent, onChange } = createOnChangeSpy(interaction);
    render(
      <InteractionOptionRow
        interaction={interaction}
        onChange={onChange}
        option={buildOption({ name: 'first' })}
      />,
    );

    const checkbox = screen.getByLabelText('Hidden');
    expect(checkbox).toHaveProperty('checked', false);

    fireEvent.click(checkbox);

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(getCurrent().options[0].meta.hidden).toBe(true);
  });

  test('unchecking hidden drops the meta.hidden key', () => {
    const option = buildOption({
      meta: { hidden: true, type: 'Dependency' },
      name: 'first',
    });
    const interaction = buildInteraction({
      options: [option, buildOption({ name: 'second' })],
    });
    const { getCurrent, onChange } = createOnChangeSpy(interaction);
    render(
      <InteractionOptionRow
        interaction={interaction}
        onChange={onChange}
        option={option}
      />,
    );

    fireEvent.click(screen.getByLabelText('Hidden'));

    expect(getCurrent().options[0].meta).toEqual({ type: 'Dependency' });
  });

  test('reflects an already-hidden option as checked', () => {
    render(
      <InteractionOptionRow
        interaction={buildInteraction()}
        onChange={() => {}}
        option={buildOption({
          meta: { hidden: true, type: '' },
          name: 'first',
        })}
      />,
    );

    expect(screen.getByLabelText('Hidden')).toHaveProperty('checked', true);
  });
});

describe('InteractionOptionRow remove button', () => {
  test('clicking Remove option commits via removeOption', () => {
    const interaction = buildInteraction();
    const { getCurrent, onChange } = createOnChangeSpy(interaction);
    render(
      <InteractionOptionRow
        interaction={interaction}
        onChange={onChange}
        option={buildOption({ name: 'first' })}
      />,
    );

    fireEvent.click(screen.getByText('Remove option'));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(getCurrent().options.map((option) => option.name)).toEqual([
      'second',
    ]);
  });
});
