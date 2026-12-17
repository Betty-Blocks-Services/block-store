import { describe, expect, test } from 'bun:test';

import type { Interaction, InteractionOption } from '@/shared';
import {
  addArgument,
  addOption,
  buildDefaultInteraction,
  canRenameOption,
  isArgumentOptionDangling,
  isInteractionNameTaken,
  isOptionNameTaken,
  isValidInteractionName,
  listDanglingArguments,
  makeUniqueOptionName,
  removeArgument,
  removeOption,
  renameOption,
  setOptionHidden,
  setOptionRequired,
  updateArgumentField,
  updateOptionField,
  updateOptionMetaType,
} from '../interactionModel';

const buildOption = (
  overrides: Partial<InteractionOption> = {},
): InteractionOption => ({
  info: 'Info',
  label: 'Label',
  meta: { type: 'PageAction' },
  name: 'pageAction',
  ...overrides,
});

const buildInteraction = (
  overrides: Partial<Interaction> = {},
): Interaction => ({
  arguments: [
    { option: 'pageAction', type: 'mutationFunction' },
    { option: 'input', type: 'mutationVariables' },
  ],
  description: 'Runs an action',
  function: '(mutation, input) => mutation({ variables: { input } })',
  label: 'Run Action',
  name: 'runAction',
  options: [
    buildOption({ name: 'pageAction' }),
    buildOption({
      configuration: {
        dependsOn: [{ action: 'CLEAR', option: 'pageAction' }],
      },
      info: 'The input variables',
      label: 'Input Variables',
      meta: { source: 'pageAction', type: 'InputVariableMap' },
      name: 'input',
    }),
    buildOption({
      configuration: {
        dependsOn: [{ action: 'CLEAR', option: 'pageAction' }],
      },
      info: 'The response',
      label: 'Response',
      meta: { source: 'pageAction', type: 'ActionResponse' },
      name: 'response',
    }),
  ],
  type: 'NATIVE',
  version: '1.0',
  ...overrides,
});

describe('buildDefaultInteraction', () => {
  test('builds a minimal interaction shape from a name', () => {
    expect(buildDefaultInteraction('redirect')).toEqual({
      arguments: [],
      description: '',
      function: '() => {}',
      label: 'redirect',
      name: 'redirect',
      options: [],
      type: 'NATIVE',
      version: '1.0',
    });
  });
});

describe('isValidInteractionName', () => {
  test('accepts a camelCase identifier', () => {
    expect(isValidInteractionName('runAction')).toBe(true);
  });

  test('trims surrounding whitespace before validating', () => {
    expect(isValidInteractionName('  runAction  ')).toBe(true);
  });

  test('rejects an empty name', () => {
    expect(isValidInteractionName('')).toBe(false);
  });

  test('rejects a name starting with a digit', () => {
    expect(isValidInteractionName('1action')).toBe(false);
  });

  test('rejects a name containing spaces or symbols', () => {
    expect(isValidInteractionName('run action')).toBe(false);
    expect(isValidInteractionName('run-action')).toBe(false);
  });
});

describe('isInteractionNameTaken', () => {
  test('returns true when the name already exists', () => {
    expect(isInteractionNameTaken('redirect', new Set(['redirect']))).toBe(
      true,
    );
  });

  test('returns false when the name is free', () => {
    expect(isInteractionNameTaken('redirect', new Set(['runAction']))).toBe(
      false,
    );
  });
});

describe('isOptionNameTaken', () => {
  test('returns true when another option already has the name', () => {
    expect(isOptionNameTaken(buildInteraction(), 'input')).toBe(true);
  });

  test('returns false when excluding the option that currently owns the name', () => {
    expect(isOptionNameTaken(buildInteraction(), 'input', 'input')).toBe(false);
  });

  test('returns false for a name no option has', () => {
    expect(isOptionNameTaken(buildInteraction(), 'missing')).toBe(false);
  });
});

describe('canRenameOption', () => {
  test('accepts a free, non-empty name', () => {
    expect(canRenameOption(buildInteraction(), 'pageAction', 'action')).toBe(
      true,
    );
  });

  test('trims whitespace before checking', () => {
    expect(
      canRenameOption(buildInteraction(), 'pageAction', '  action  '),
    ).toBe(true);
  });

  test('rejects an empty name', () => {
    expect(canRenameOption(buildInteraction(), 'pageAction', '   ')).toBe(
      false,
    );
  });

  test('rejects a name already used by another option', () => {
    expect(canRenameOption(buildInteraction(), 'pageAction', 'input')).toBe(
      false,
    );
  });

  test('accepts the option keeping its own current name', () => {
    expect(
      canRenameOption(buildInteraction(), 'pageAction', 'pageAction'),
    ).toBe(true);
  });
});

describe('makeUniqueOptionName', () => {
  test('returns the base name when it is free', () => {
    expect(makeUniqueOptionName(new Set())).toBe('newOption');
  });

  test('suffixes with 2 when the base name is taken', () => {
    expect(makeUniqueOptionName(new Set(['newOption']))).toBe('newOption2');
  });

  test('increments the suffix until a free name is found', () => {
    expect(
      makeUniqueOptionName(new Set(['newOption', 'newOption2', 'newOption3'])),
    ).toBe('newOption4');
  });

  test('accepts a custom base name', () => {
    expect(makeUniqueOptionName(new Set(['input']), 'input')).toBe('input2');
  });
});

describe('renameOption', () => {
  test('renames the option itself', () => {
    const next = renameOption(buildInteraction(), 'pageAction', 'action');

    expect(next.options.map((option) => option.name)).toEqual([
      'action',
      'input',
      'response',
    ]);
  });

  test('cascades the rename into referencing arguments', () => {
    const next = renameOption(buildInteraction(), 'pageAction', 'action');

    expect(next.arguments).toEqual([
      { option: 'action', type: 'mutationFunction' },
      { option: 'input', type: 'mutationVariables' },
    ]);
  });

  test('cascades the rename into other options meta.source', () => {
    const next = renameOption(buildInteraction(), 'pageAction', 'action');

    const input = next.options.find((option) => option.name === 'input');
    const response = next.options.find((option) => option.name === 'response');

    expect(input?.meta.source).toBe('action');
    expect(response?.meta.source).toBe('action');
  });

  test('cascades the rename into configuration.dependsOn entries', () => {
    const next = renameOption(buildInteraction(), 'pageAction', 'action');

    const input = next.options.find((option) => option.name === 'input');

    expect(input?.configuration?.dependsOn).toEqual([
      { action: 'CLEAR', option: 'action' },
    ]);
  });

  test('leaves options untouched when they neither carry the renamed name nor reference it', () => {
    const original = buildInteraction();
    const next = renameOption(original, 'input', 'inputVariables');

    const pageAction = next.options.find(
      (option) => option.name === 'pageAction',
    );

    expect(pageAction).toEqual(
      original.options.find((option) => option.name === 'pageAction'),
    );
  });

  test('leaves configuration untouched when dependsOn does not reference the renamed option', () => {
    const original = buildInteraction();
    const next = renameOption(original, 'input', 'inputVariables');

    const response = next.options.find((option) => option.name === 'response');

    expect(response?.configuration).toEqual(
      original.options.find((option) => option.name === 'response')
        ?.configuration,
    );
  });
});

describe('addOption / removeOption', () => {
  test('addOption appends a minimal option', () => {
    const next = addOption(buildInteraction(), 'newOption');

    expect(next.options.at(-1)).toEqual({
      info: '',
      label: '',
      meta: { type: '' },
      name: 'newOption',
    });
  });

  test('removeOption drops only the named option', () => {
    const next = removeOption(buildInteraction(), 'response');

    expect(next.options.map((option) => option.name)).toEqual([
      'pageAction',
      'input',
    ]);
  });

  test('removeOption leaves dangling arguments in place (surfaced in the UI instead)', () => {
    const withDanglingArgument = buildInteraction({
      arguments: [{ option: 'pageAction', type: 'mutationFunction' }],
    });

    const next = removeOption(withDanglingArgument, 'pageAction');

    expect(next.arguments).toEqual([
      { option: 'pageAction', type: 'mutationFunction' },
    ]);
  });

  test('removeOption clears meta.source on other options that referenced it', () => {
    const next = removeOption(buildInteraction(), 'pageAction');

    const input = next.options.find((option) => option.name === 'input');

    expect(input?.meta).toEqual({ type: 'InputVariableMap' });
    expect('source' in (input?.meta ?? {})).toBe(false);
  });

  test('removeOption drops the whole configuration key when dependsOn becomes empty', () => {
    const next = removeOption(buildInteraction(), 'pageAction');

    const input = next.options.find((option) => option.name === 'input');

    expect('configuration' in (input ?? {})).toBe(false);
  });

  test('removeOption keeps unrelated dependsOn entries when filtering out the removed one', () => {
    const withExtraDependency = buildInteraction({
      options: [
        buildOption({ name: 'pageAction' }),
        buildOption({
          configuration: {
            dependsOn: [
              { action: 'CLEAR', option: 'pageAction' },
              { action: 'CLEAR', option: 'otherOption' },
            ],
          },
          meta: { source: 'pageAction', type: 'InputVariableMap' },
          name: 'input',
        }),
      ],
    });

    const next = removeOption(withExtraDependency, 'pageAction');
    const input = next.options.find((option) => option.name === 'input');

    expect(input?.configuration).toEqual({
      dependsOn: [{ action: 'CLEAR', option: 'otherOption' }],
    });
  });

  test('removeOption leaves options that neither reference nor own the removed name untouched', () => {
    const original = buildInteraction();
    const next = removeOption(original, 'response');

    const pageAction = next.options.find(
      (option) => option.name === 'pageAction',
    );

    expect(pageAction).toEqual(
      original.options.find((option) => option.name === 'pageAction'),
    );
  });
});

describe('updateOptionField', () => {
  test('patches label and info while preserving nested meta/configuration', () => {
    const next = updateOptionField(buildInteraction(), 'input', {
      label: 'Renamed label',
    });

    const input = next.options.find((option) => option.name === 'input');

    expect(input?.label).toBe('Renamed label');
    expect(input?.meta).toEqual({
      source: 'pageAction',
      type: 'InputVariableMap',
    });
    expect(input?.configuration).toEqual({
      dependsOn: [{ action: 'CLEAR', option: 'pageAction' }],
    });
  });

  test('leaves other options fully untouched', () => {
    const original = buildInteraction();
    const next = updateOptionField(original, 'input', { info: 'Changed' });

    const response = next.options.find((option) => option.name === 'response');

    expect(response).toEqual(
      original.options.find((option) => option.name === 'response'),
    );
  });
});

describe('updateOptionMetaType', () => {
  test('patches meta.type while preserving meta.source', () => {
    const next = updateOptionMetaType(buildInteraction(), 'input', 'AnyMap');

    const input = next.options.find((option) => option.name === 'input');

    expect(input?.meta).toEqual({ source: 'pageAction', type: 'AnyMap' });
  });
});

describe('setOptionRequired', () => {
  test('setting required true adds validations.required on an option without validations', () => {
    const next = setOptionRequired(buildInteraction(), 'pageAction', true);

    const pageAction = next.options.find(
      (option) => option.name === 'pageAction',
    );

    expect(pageAction?.meta.validations).toEqual({ required: true });
  });

  test('setting required true preserves an already-present validations object', () => {
    const withValidations = buildInteraction({
      options: [
        buildOption({
          meta: { type: 'PageAction', validations: {} },
          name: 'pageAction',
        }),
      ],
    });

    const next = setOptionRequired(withValidations, 'pageAction', true);
    const pageAction = next.options.find(
      (option) => option.name === 'pageAction',
    );

    expect(pageAction?.meta.validations).toEqual({ required: true });
  });

  test('setting required false deletes the validations key entirely', () => {
    const withRequired = buildInteraction({
      options: [
        buildOption({
          meta: { type: 'PageAction', validations: { required: true } },
          name: 'pageAction',
        }),
      ],
    });

    const next = setOptionRequired(withRequired, 'pageAction', false);
    const pageAction = next.options.find(
      (option) => option.name === 'pageAction',
    );

    expect(pageAction?.meta).toEqual({ type: 'PageAction' });
    expect('validations' in (pageAction?.meta ?? {})).toBe(false);
  });

  test('setting required false on an option without validations is a no-op', () => {
    const next = setOptionRequired(buildInteraction(), 'pageAction', false);
    const pageAction = next.options.find(
      (option) => option.name === 'pageAction',
    );

    expect(pageAction?.meta).toEqual({ type: 'PageAction' });
  });

  test('leaves other options untouched', () => {
    const original = buildInteraction();
    const next = setOptionRequired(original, 'pageAction', true);

    const input = next.options.find((option) => option.name === 'input');

    expect(input).toEqual(
      original.options.find((option) => option.name === 'input'),
    );
  });
});

describe('setOptionHidden', () => {
  test('setting hidden true adds meta.hidden while preserving the rest of meta', () => {
    const next = setOptionHidden(buildInteraction(), 'input', true);

    const input = next.options.find((option) => option.name === 'input');

    expect(input?.meta).toEqual({
      hidden: true,
      source: 'pageAction',
      type: 'InputVariableMap',
    });
  });

  test('setting hidden false deletes the hidden key entirely', () => {
    const withHidden = buildInteraction({
      options: [
        buildOption({
          meta: { hidden: true, type: 'Dependency' },
          name: 'i18n',
        }),
      ],
    });

    const next = setOptionHidden(withHidden, 'i18n', false);
    const i18n = next.options.find((option) => option.name === 'i18n');

    expect(i18n?.meta).toEqual({ type: 'Dependency' });
    expect('hidden' in (i18n?.meta ?? {})).toBe(false);
  });

  test('setting hidden false on an option without hidden is a no-op', () => {
    const next = setOptionHidden(buildInteraction(), 'pageAction', false);
    const pageAction = next.options.find(
      (option) => option.name === 'pageAction',
    );

    expect(pageAction?.meta).toEqual({ type: 'PageAction' });
  });

  test('leaves other options untouched', () => {
    const original = buildInteraction();
    const next = setOptionHidden(original, 'pageAction', true);

    const input = next.options.find((option) => option.name === 'input');

    expect(input).toEqual(
      original.options.find((option) => option.name === 'input'),
    );
  });
});

describe('argument list editing', () => {
  test('addArgument appends an empty argument', () => {
    const next = addArgument(buildInteraction());

    expect(next.arguments.at(-1)).toEqual({ option: '', type: '' });
  });

  test('removeArgument drops only the argument at the given index', () => {
    const next = removeArgument(buildInteraction(), 0);

    expect(next.arguments).toEqual([
      { option: 'input', type: 'mutationVariables' },
    ]);
  });

  test('updateArgumentField patches only the targeted argument', () => {
    const next = updateArgumentField(buildInteraction(), 1, {
      type: 'variableSetter',
    });

    expect(next.arguments).toEqual([
      { option: 'pageAction', type: 'mutationFunction' },
      { option: 'input', type: 'variableSetter' },
    ]);
  });
});

describe('dangling argument detection', () => {
  test('isArgumentOptionDangling is false for a blank option (not yet chosen)', () => {
    expect(isArgumentOptionDangling(buildInteraction(), '')).toBe(false);
  });

  test('isArgumentOptionDangling is false for an existing option name', () => {
    expect(isArgumentOptionDangling(buildInteraction(), 'pageAction')).toBe(
      false,
    );
  });

  test('isArgumentOptionDangling is true for a name with no matching option', () => {
    expect(isArgumentOptionDangling(buildInteraction(), 'missing')).toBe(true);
  });

  test('listDanglingArguments returns only arguments whose option no longer exists', () => {
    const withDangling = buildInteraction({
      arguments: [
        { option: 'pageAction', type: 'mutationFunction' },
        { option: 'missing', type: 'variableSetter' },
      ],
    });

    expect(listDanglingArguments(withDangling)).toEqual([
      { option: 'missing', type: 'variableSetter' },
    ]);
  });

  test('listDanglingArguments returns an empty array when every argument resolves', () => {
    expect(listDanglingArguments(buildInteraction())).toEqual([]);
  });
});
