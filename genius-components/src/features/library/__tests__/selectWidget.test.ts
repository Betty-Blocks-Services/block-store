import { beforeEach, describe, expect, mock, test } from 'bun:test';

import { useEditorStore } from '@/stores/editorStore';
import { selectWidget } from '../selectWidget';

const navigate = mock(() => Promise.resolve());

beforeEach(() => {
  navigate.mockClear();

  useEditorStore.setState({
    dirty: false,
    draft: null,
    pristine: null,
    selectedName: null,
    switchCount: 0,
  });
});

describe('selectWidget', () => {
  test('navigates to the component-editor route for the given name', () => {
    selectWidget('widget-a', navigate);

    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith('/component-editor/widget-a');
  });

  test('URL-encodes the component name in the route', () => {
    selectWidget('widget a/b', navigate);

    expect(navigate).toHaveBeenCalledWith('/component-editor/widget%20a%2Fb');
  });

  test('does not navigate when the name is already selected', () => {
    useEditorStore.setState({ selectedName: 'widget-a' });

    selectWidget('widget-a', navigate);

    expect(navigate).not.toHaveBeenCalled();
  });
});
