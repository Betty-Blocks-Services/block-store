import { beforeEach, describe, expect, mock, test } from 'bun:test';

import { useInteractionEditorStore } from '@/stores/interactionEditorStore';
import { selectInteraction } from '../selectInteraction';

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

describe('selectInteraction', () => {
  test('navigates to the interaction-editor route for the given name', () => {
    selectInteraction('runAction', navigate);

    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith('/interaction-editor/runAction');
  });

  test('URL-encodes the interaction name in the route', () => {
    selectInteraction('run action/x', navigate);

    expect(navigate).toHaveBeenCalledWith(
      '/interaction-editor/run%20action%2Fx',
    );
  });

  test('does not navigate when the name is already selected', () => {
    useInteractionEditorStore.setState({ selectedName: 'runAction' });

    selectInteraction('runAction', navigate);

    expect(navigate).not.toHaveBeenCalled();
  });
});
