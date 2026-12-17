import { describe, expect, test } from 'bun:test';

import type { Interaction, InteractionOption } from '@/shared';
import { INTERACTION_OPTION_FLAGS } from '../interactionOptionFlags';

const buildOption = (
  overrides: Partial<InteractionOption> = {},
): InteractionOption => ({
  info: '',
  label: '',
  meta: { type: 'Value' },
  name: 'locale',
  ...overrides,
});

const buildInteraction = (
  overrides: Partial<Interaction> = {},
): Interaction => ({
  arguments: [],
  description: '',
  function: '() => {}',
  label: 'Set language',
  name: 'setLanguage',
  options: [buildOption()],
  type: 'NATIVE',
  version: '2.0',
  ...overrides,
});

const readOption = (
  interaction: Interaction,
  name: string,
): InteractionOption => {
  const option = interaction.options.find(
    (candidate) => candidate.name === name,
  );

  if (!option) throw new Error(`missing option ${name}`);

  return option;
};

describe('INTERACTION_OPTION_FLAGS', () => {
  test('exposes unique change ids and labels', () => {
    const changeIds = INTERACTION_OPTION_FLAGS.map((flag) => flag.changeId);
    const labels = INTERACTION_OPTION_FLAGS.map((flag) => flag.label);

    expect(new Set(changeIds).size).toBe(changeIds.length);
    expect(new Set(labels).size).toBe(labels.length);
  });

  test('covers the meta booleans the editor writes', () => {
    expect(INTERACTION_OPTION_FLAGS.map((flag) => flag.changeId)).toEqual([
      'meta.validations.required',
      'meta.hidden',
    ]);
  });

  INTERACTION_OPTION_FLAGS.forEach((flag) => {
    describe(flag.label, () => {
      test('reads undefined on a bare option', () => {
        expect(flag.read(buildOption())).toBeUndefined();
      });

      test('setting true is observable through read', () => {
        const next = flag.set(buildInteraction(), 'locale', true);

        expect(flag.read(readOption(next, 'locale'))).toBe(true);
      });

      test('setting false again restores the bare meta', () => {
        const enabled = flag.set(buildInteraction(), 'locale', true);
        const cleared = flag.set(enabled, 'locale', false);

        expect(readOption(cleared, 'locale').meta).toEqual({ type: 'Value' });
        expect(flag.read(readOption(cleared, 'locale'))).toBeUndefined();
      });
    });
  });
});
