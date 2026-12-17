import { beforeEach, describe, expect, test } from 'bun:test';

import {
  selectPreviewSource,
  useEditorUiStore,
  type FocusRequest,
} from '../editorUiStore';

const resetStore = (): void => {
  useEditorUiStore.setState({
    activeTab: 'metadata',
    codeSubTab: 'jss',
    focusRequest: null,
    previewSourceOverride: null,
    rightPaneView: 'playground',
  });
};

describe('useEditorUiStore', () => {
  beforeEach(() => {
    resetStore();
  });

  test('starts on the metadata tab with no focus request', () => {
    const state = useEditorUiStore.getState();

    expect(state.activeTab).toBe('metadata');
    expect(state.focusRequest).toBeNull();
  });

  test('starts with the playground pane in view', () => {
    expect(useEditorUiStore.getState().rightPaneView).toBe('playground');
  });

  test('setRightPaneView switches to the changes pane', () => {
    useEditorUiStore.getState().setRightPaneView('changes');

    expect(useEditorUiStore.getState().rightPaneView).toBe('changes');
  });

  test('setActiveTab switches the active tab', () => {
    useEditorUiStore.getState().setActiveTab('data');

    expect(useEditorUiStore.getState().activeTab).toBe('data');
  });

  test('requestFocus sets both the focus request and the active tab', () => {
    const request: FocusRequest = { fieldKey: 'label', tab: 'options' };

    useEditorUiStore.getState().requestFocus(request);

    const state = useEditorUiStore.getState();

    expect(state.focusRequest).toEqual(request);
    expect(state.activeTab).toBe('options');
  });

  test('clearFocusRequest resets the focus request without touching the tab', () => {
    useEditorUiStore
      .getState()
      .requestFocus({ fieldKey: 'label', tab: 'options' });
    useEditorUiStore.getState().clearFocusRequest();

    const state = useEditorUiStore.getState();

    expect(state.focusRequest).toBeNull();
    expect(state.activeTab).toBe('options');
  });

  test('selectPreviewSource falls back to the tab default when no override is set', () => {
    useEditorUiStore.getState().setActiveTab('example');

    expect(selectPreviewSource(useEditorUiStore.getState())).toBe('example');
  });

  test('selectPreviewSource falls back to the prefab tab default', () => {
    useEditorUiStore.getState().setActiveTab('prefab');

    expect(selectPreviewSource(useEditorUiStore.getState())).toBe('prefab');
  });

  test('setPreviewSource sets an explicit override', () => {
    useEditorUiStore.getState().setPreviewSource('prefab');

    expect(selectPreviewSource(useEditorUiStore.getState())).toBe('prefab');
  });

  test('switching to a tab whose default matches the override keeps the override', () => {
    useEditorUiStore.getState().setActiveTab('code');
    useEditorUiStore.getState().setPreviewSource('widget');

    useEditorUiStore.getState().setActiveTab('data');

    const state = useEditorUiStore.getState();

    expect(state.previewSourceOverride).toBe('widget');
    expect(selectPreviewSource(state)).toBe('widget');
  });

  test('switching to a tab whose default conflicts with the override clears it', () => {
    useEditorUiStore.getState().setActiveTab('code');
    useEditorUiStore.getState().setPreviewSource('prefab');

    useEditorUiStore.getState().setActiveTab('data');

    const state = useEditorUiStore.getState();

    expect(state.previewSourceOverride).toBeNull();
    expect(selectPreviewSource(state)).toBe('widget');
  });

  test('re-activating the same tab keeps a conflicting override untouched', () => {
    useEditorUiStore.getState().setActiveTab('prefab');
    useEditorUiStore.getState().setPreviewSource('widget');

    useEditorUiStore.getState().setActiveTab('prefab');

    expect(useEditorUiStore.getState().previewSourceOverride).toBe('widget');
  });

  test('starts with jss as the code sub-tab', () => {
    expect(useEditorUiStore.getState().codeSubTab).toBe('jss');
  });

  test('setCodeSubTab switches the code sub-tab', () => {
    useEditorUiStore.getState().setCodeSubTab('packages');

    expect(useEditorUiStore.getState().codeSubTab).toBe('packages');
  });

  test('requestFocus applies the same override-clearing rule as setActiveTab', () => {
    useEditorUiStore.getState().setActiveTab('code');
    useEditorUiStore.getState().setPreviewSource('prefab');

    useEditorUiStore
      .getState()
      .requestFocus({ fieldKey: 'label', tab: 'data' });

    const state = useEditorUiStore.getState();

    expect(state.previewSourceOverride).toBeNull();
    expect(state.focusRequest).toEqual({ fieldKey: 'label', tab: 'data' });
  });
});
