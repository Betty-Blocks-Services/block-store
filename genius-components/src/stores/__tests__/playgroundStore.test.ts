import { beforeEach, describe, expect, test } from 'bun:test';

import type { Widget } from '@/shared';
import { useEditorStore } from '../editorStore';
import { initPlaygroundSync, usePlaygroundStore } from '../playgroundStore';
import { useWidgetStore } from '../widgetStore';

const buildWidget = (name: string): Widget => ({
  category: '',
  dependencies: '[]',
  description: '',
  jss: '',
  jsx: '',
  metadata: '{}',
  name,
  optionsCategories: '[]',
  pagevariables: '{}',
  params: '[]',
  triggers: '[]',
  type: 'component',
});

const resetStore = (): void => {
  usePlaygroundStore.setState({
    envMode: 'dev',
    pageVariableValues: {},
    popoutMode: null,
    testOptions: {},
  });
};

describe('usePlaygroundStore', () => {
  beforeEach(() => {
    resetStore();
  });

  test('starts with dev envMode', () => {
    expect(usePlaygroundStore.getState().envMode).toBe('dev');
  });

  test('setEnvMode switches to prod', () => {
    usePlaygroundStore.getState().setEnvMode('prod');

    expect(usePlaygroundStore.getState().envMode).toBe('prod');
  });

  test('setEnvMode switches back to dev', () => {
    usePlaygroundStore.getState().setEnvMode('prod');
    usePlaygroundStore.getState().setEnvMode('dev');

    expect(usePlaygroundStore.getState().envMode).toBe('dev');
  });

  test('starts with an empty pageVariableValues map', () => {
    expect(usePlaygroundStore.getState().pageVariableValues).toEqual({});
  });

  test('setPageVariableValue adds a new variable', () => {
    usePlaygroundStore.getState().setPageVariableValue('name', 'Betty');

    expect(usePlaygroundStore.getState().pageVariableValues).toEqual({
      name: 'Betty',
    });
  });

  test('setPageVariableValue preserves existing variables', () => {
    usePlaygroundStore.getState().setPageVariableValue('name', 'Betty');
    usePlaygroundStore.getState().setPageVariableValue('age', 5);

    expect(usePlaygroundStore.getState().pageVariableValues).toEqual({
      age: 5,
      name: 'Betty',
    });
  });

  test('setPageVariableValue overwrites an existing variable', () => {
    usePlaygroundStore.getState().setPageVariableValue('name', 'Betty');
    usePlaygroundStore.getState().setPageVariableValue('name', 'Blocks');

    expect(usePlaygroundStore.getState().pageVariableValues).toEqual({
      name: 'Blocks',
    });
  });

  test('resetPageVariableValues clears all variables', () => {
    usePlaygroundStore.getState().setPageVariableValue('name', 'Betty');
    usePlaygroundStore.getState().resetPageVariableValues();

    expect(usePlaygroundStore.getState().pageVariableValues).toEqual({});
  });

  test('starts with an empty testOptions map', () => {
    expect(usePlaygroundStore.getState().testOptions).toEqual({});
  });

  test('setTestOption adds a new option', () => {
    usePlaygroundStore.getState().setTestOption('label', 'Click me');

    expect(usePlaygroundStore.getState().testOptions).toEqual({
      label: 'Click me',
    });
  });

  test('setTestOption preserves existing options', () => {
    usePlaygroundStore.getState().setTestOption('label', 'Click me');
    usePlaygroundStore.getState().setTestOption('disabled', true);

    expect(usePlaygroundStore.getState().testOptions).toEqual({
      disabled: true,
      label: 'Click me',
    });
  });

  test('setTestOption overwrites an existing option', () => {
    usePlaygroundStore.getState().setTestOption('disabled', true);
    usePlaygroundStore.getState().setTestOption('disabled', false);

    expect(usePlaygroundStore.getState().testOptions).toEqual({
      disabled: false,
    });
  });

  test('resetTestOptions clears all options', () => {
    usePlaygroundStore.getState().setTestOption('label', 'Click me');
    usePlaygroundStore.getState().resetTestOptions();

    expect(usePlaygroundStore.getState().testOptions).toEqual({});
  });

  test('starts with a null popoutMode', () => {
    expect(usePlaygroundStore.getState().popoutMode).toBeNull();
  });

  test('setPopoutMode opens the window popout', () => {
    usePlaygroundStore.getState().setPopoutMode('window');

    expect(usePlaygroundStore.getState().popoutMode).toBe('window');
  });

  test('setPopoutMode closes the popout', () => {
    usePlaygroundStore.getState().setPopoutMode('window');
    usePlaygroundStore.getState().setPopoutMode(null);

    expect(usePlaygroundStore.getState().popoutMode).toBeNull();
  });
});

describe('initPlaygroundSync', () => {
  beforeEach(() => {
    resetStore();
    useWidgetStore.setState({
      widgets: [buildWidget('Alpha'), buildWidget('Beta')],
    });
  });

  test('resets test options and page variable values when the editor switches components', () => {
    initPlaygroundSync();

    useEditorStore.getState().select('Alpha');
    usePlaygroundStore.getState().setTestOption('label', 'Click me');
    usePlaygroundStore.getState().setPageVariableValue('name', 'Betty');

    useEditorStore.getState().select('Beta');

    expect(usePlaygroundStore.getState().testOptions).toEqual({});
    expect(usePlaygroundStore.getState().pageVariableValues).toEqual({});
  });

  test('calling it again is a no-op guarded by the initialized flag', () => {
    initPlaygroundSync();
    initPlaygroundSync();

    useEditorStore.getState().select('Alpha');
    usePlaygroundStore.getState().setTestOption('label', 'Click me');
    useEditorStore.getState().select('Beta');

    expect(usePlaygroundStore.getState().testOptions).toEqual({});
  });
});
