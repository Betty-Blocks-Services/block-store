import { beforeEach, describe, expect, test } from 'bun:test';

import { useInteractionEditorUiStore } from '../interactionEditorUiStore';

beforeEach(() => {
  useInteractionEditorUiStore.setState({
    activeTab: 'details',
    isChangesPanelOpen: false,
  });
});

describe('useInteractionEditorUiStore', () => {
  test('defaults to the details tab', () => {
    expect(useInteractionEditorUiStore.getState().activeTab).toBe('details');
  });

  test('setActiveTab updates the active tab', () => {
    useInteractionEditorUiStore.getState().setActiveTab('options');

    expect(useInteractionEditorUiStore.getState().activeTab).toBe('options');
  });

  test('defaults to the changes panel closed', () => {
    expect(useInteractionEditorUiStore.getState().isChangesPanelOpen).toBe(
      false,
    );
  });

  test('openChangesPanel opens the panel', () => {
    useInteractionEditorUiStore.getState().openChangesPanel();

    expect(useInteractionEditorUiStore.getState().isChangesPanelOpen).toBe(
      true,
    );
  });

  test('closeChangesPanel closes the panel', () => {
    useInteractionEditorUiStore.getState().openChangesPanel();
    useInteractionEditorUiStore.getState().closeChangesPanel();

    expect(useInteractionEditorUiStore.getState().isChangesPanelOpen).toBe(
      false,
    );
  });
});
