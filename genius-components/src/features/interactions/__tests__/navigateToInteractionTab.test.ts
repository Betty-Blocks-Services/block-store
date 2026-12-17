import { beforeEach, describe, expect, mock, test } from 'bun:test';

import { useInteractionEditorStore } from '@/stores/interactionEditorStore';
import { navigateToInteractionTab } from '../navigateToInteractionTab';

const navigate = mock(() => Promise.resolve());

beforeEach(() => {
  navigate.mockClear();

  useInteractionEditorStore.setState({
    dirty: false,
    draft: null,
    pristine: null,
    selectedName: null,
  });
});

describe('navigateToInteractionTab', () => {
  test('does nothing when no interaction is selected', () => {
    navigateToInteractionTab('details', navigate);

    expect(navigate).not.toHaveBeenCalled();
  });

  test('navigates to the tab slug for the selected interaction, replacing history', () => {
    useInteractionEditorStore.setState({ selectedName: 'runAction' });

    navigateToInteractionTab('options', navigate);

    expect(navigate).toHaveBeenCalledWith(
      '/interaction-editor/runAction/options',
      { replace: true },
    );
  });

  test('URL-encodes the interaction name in the route', () => {
    useInteractionEditorStore.setState({ selectedName: 'run action/x' });

    navigateToInteractionTab('function', navigate);

    expect(navigate).toHaveBeenCalledWith(
      '/interaction-editor/run%20action%2Fx/function',
      { replace: true },
    );
  });
});
