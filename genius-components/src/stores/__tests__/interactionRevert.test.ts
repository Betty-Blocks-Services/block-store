import { describe, expect, test } from 'bun:test';

import type {
  Interaction,
  InteractionArgument,
  InteractionOption,
} from '@/shared';
import {
  computeDetailFieldRevertPatch,
  computeGroupRevertPatch,
  revertOptionByName,
} from '../interactionRevert';

const buildOption = (
  overrides: Partial<InteractionOption> = {},
): InteractionOption => ({
  info: 'Info',
  label: 'Label',
  meta: { type: 'PageVariable' },
  name: 'option',
  ...overrides,
});

const buildArgument = (
  overrides: Partial<InteractionArgument> = {},
): InteractionArgument => ({
  option: 'option',
  type: 'type',
  ...overrides,
});

const buildInteraction = (
  overrides: Partial<Interaction> = {},
): Interaction => ({
  arguments: [],
  description: 'Description',
  function: '() => {}',
  label: 'Label',
  name: 'runAction',
  options: [],
  type: 'NATIVE',
  version: '1.0',
  ...overrides,
});

describe('computeGroupRevertPatch', () => {
  const pristine = buildInteraction({
    arguments: [buildArgument({ option: 'pristineOption' })],
    description: 'Pristine description',
    function: '(x) => x',
    index: 3,
    label: 'Pristine label',
    options: [buildOption({ name: 'pristineOption' })],
  });

  test('details reverts label, description, and index', () => {
    expect(computeGroupRevertPatch('details', pristine)).toEqual({
      description: 'Pristine description',
      index: 3,
      label: 'Pristine label',
    });
  });

  test('function reverts the function body', () => {
    expect(computeGroupRevertPatch('function', pristine)).toEqual({
      function: '(x) => x',
    });
  });

  test('options reverts the whole options array', () => {
    expect(computeGroupRevertPatch('options', pristine)).toEqual({
      options: pristine.options,
    });
  });

  test('arguments reverts the whole arguments array', () => {
    expect(computeGroupRevertPatch('arguments', pristine)).toEqual({
      arguments: pristine.arguments,
    });
  });
});

describe('computeDetailFieldRevertPatch', () => {
  const pristine = buildInteraction({
    description: 'Pristine description',
    index: 3,
    label: 'Pristine label',
  });

  test('reverts only label', () => {
    expect(computeDetailFieldRevertPatch('label', pristine)).toEqual({
      label: 'Pristine label',
    });
  });

  test('reverts only description', () => {
    expect(computeDetailFieldRevertPatch('description', pristine)).toEqual({
      description: 'Pristine description',
    });
  });

  test('reverts only index', () => {
    expect(computeDetailFieldRevertPatch('index', pristine)).toEqual({
      index: 3,
    });
  });

  test('reverts index to undefined when pristine has none', () => {
    const pristineWithoutIndex = buildInteraction();

    expect(
      computeDetailFieldRevertPatch('index', pristineWithoutIndex),
    ).toEqual({});
  });
});

describe('revertOptionByName', () => {
  test('removes an option that exists in draft but not pristine (added)', () => {
    const pristineOptions = [buildOption({ name: 'a' })];
    const draftOptions = [
      buildOption({ name: 'a' }),
      buildOption({ name: 'b' }),
    ];

    const result = revertOptionByName(pristineOptions, draftOptions, 'b');

    expect(result.map((option) => option.name)).toEqual(['a']);
  });

  test('re-inserts an option that exists in pristine but not draft (removed) at its original index', () => {
    const pristineOptions = [
      buildOption({ name: 'a' }),
      buildOption({ name: 'b', label: 'B' }),
      buildOption({ name: 'c' }),
    ];
    const draftOptions = [
      buildOption({ name: 'a' }),
      buildOption({ name: 'c' }),
    ];

    const result = revertOptionByName(pristineOptions, draftOptions, 'b');

    expect(result.map((option) => option.name)).toEqual(['a', 'b', 'c']);
    expect(result[1]).toEqual(pristineOptions[1]);
  });

  test('replaces a modified option with its pristine copy', () => {
    const pristineOptions = [
      buildOption({ name: 'a', label: 'Pristine label' }),
    ];
    const draftOptions = [buildOption({ name: 'a', label: 'Draft label' })];

    const result = revertOptionByName(pristineOptions, draftOptions, 'a');

    expect(result).toEqual(pristineOptions);
  });

  test('is a no-op when the name exists in neither array', () => {
    const pristineOptions = [buildOption({ name: 'a' })];
    const draftOptions = [buildOption({ name: 'a' })];

    const result = revertOptionByName(pristineOptions, draftOptions, 'missing');

    expect(result).toEqual(draftOptions);
  });

  test('preserves other add/remove/modify changes and order when reverting one removed option', () => {
    const pristineOptions = [
      buildOption({ name: 'a' }),
      buildOption({ name: 'b', label: 'Pristine B' }),
      buildOption({ name: 'c' }),
    ];
    const draftOptions = [
      buildOption({ name: 'a' }),
      buildOption({ name: 'c', label: 'Modified C' }),
      buildOption({ name: 'd' }),
    ];

    const result = revertOptionByName(pristineOptions, draftOptions, 'b');

    expect(result.map((option) => option.name)).toEqual(['a', 'b', 'c', 'd']);
    expect(result.find((option) => option.name === 'c')?.label).toBe(
      'Modified C',
    );
    expect(result.find((option) => option.name === 'd')).toBeDefined();
  });

  test('restores original order regardless of revert order when two adjacent options were removed (revert later-name first)', () => {
    const pristineOptions = [
      buildOption({ name: 'a' }),
      buildOption({ name: 'b' }),
      buildOption({ name: 'c' }),
    ];
    const draftOptions = [buildOption({ name: 'c' })];

    const afterFirstRevert = revertOptionByName(
      pristineOptions,
      draftOptions,
      'b',
    );
    const afterSecondRevert = revertOptionByName(
      pristineOptions,
      afterFirstRevert,
      'a',
    );

    expect(afterSecondRevert.map((option) => option.name)).toEqual([
      'a',
      'b',
      'c',
    ]);
  });

  test('restores original order regardless of revert order when two adjacent options were removed (revert earlier-name first)', () => {
    const pristineOptions = [
      buildOption({ name: 'a' }),
      buildOption({ name: 'b' }),
      buildOption({ name: 'c' }),
    ];
    const draftOptions = [buildOption({ name: 'c' })];

    const afterFirstRevert = revertOptionByName(
      pristineOptions,
      draftOptions,
      'a',
    );
    const afterSecondRevert = revertOptionByName(
      pristineOptions,
      afterFirstRevert,
      'b',
    );

    expect(afterSecondRevert.map((option) => option.name)).toEqual([
      'a',
      'b',
      'c',
    ]);
  });
});
