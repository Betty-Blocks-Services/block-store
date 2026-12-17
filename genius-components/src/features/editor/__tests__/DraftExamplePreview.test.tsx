import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { cleanup, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';

import type { PreviewProps } from '@/lib/render';
import { useWidgetStore } from '@/stores/widgetStore';
import type { Widget } from '@/shared';
import { DraftExamplePreview } from '../DraftExamplePreview';

const PreviewStub = ({
  example,
  mode,
  widgetName,
  widgets,
}: PreviewProps): ReactElement => (
  <div
    data-mode={mode ?? ''}
    data-testid="preview-stub"
    data-widget-name={widgetName ?? ''}
    data-widgets={JSON.stringify(
      widgets.map(({ jsx, name }) => ({ jsx, name })),
    )}
  >
    {example}
  </div>
);

const buildWidget = (overrides: Partial<Widget> = {}): Widget => ({
  category: 'General',
  dependencies: '[]',
  description: '',
  jss: '{}',
  jsx: '<div />',
  metadata: '{}',
  name: 'Button',
  optionsCategories: '[]',
  pagevariables: '{}',
  params: '[]',
  triggers: '[]',
  type: 'component',
  ...overrides,
});

beforeEach(() => {
  useWidgetStore.setState({ hasLoaded: false, isLoading: false, widgets: [] });
});

afterEach(() => {
  cleanup();
});

describe('DraftExamplePreview empty state', () => {
  test('shows a placeholder and renders no Preview when code is empty', () => {
    const draft = buildWidget();

    render(
      <DraftExamplePreview
        code=""
        draft={draft}
        PreviewComponent={PreviewStub}
      />,
    );

    expect(screen.getByText('Nothing to preview yet.')).toBeDefined();
    expect(screen.queryByTestId('preview-stub')).toBeNull();
  });
});

describe('DraftExamplePreview substitution', () => {
  test('substitutes the draft into the store widget with the matching name', () => {
    const storedButton = buildWidget({ jsx: '<div>stale</div>' });
    const otherWidget = buildWidget({
      jsx: '<span>keep me</span>',
      name: 'Card',
    });
    useWidgetStore.setState({ widgets: [storedButton, otherWidget] });

    const draft = buildWidget({ jsx: '<div>fresh</div>' });

    render(
      <DraftExamplePreview
        code="<Button />"
        draft={draft}
        PreviewComponent={PreviewStub}
      />,
    );

    const stub = screen.getByTestId('preview-stub');
    expect(stub.getAttribute('data-mode')).toBe('dev');
    expect(stub.getAttribute('data-widget-name')).toBe('Button');
    expect(JSON.parse(stub.getAttribute('data-widgets') ?? '[]')).toEqual([
      { jsx: '<div>fresh</div>', name: 'Button' },
      { jsx: '<span>keep me</span>', name: 'Card' },
    ]);
  });

  test('leaves the widgets list unchanged when the draft name has no match in the store', () => {
    const storedCard = buildWidget({
      jsx: '<span>keep me</span>',
      name: 'Card',
    });
    useWidgetStore.setState({ widgets: [storedCard] });

    const draft = buildWidget({ jsx: '<div>fresh</div>', name: 'NewWidget' });

    render(
      <DraftExamplePreview
        code="<NewWidget />"
        draft={draft}
        PreviewComponent={PreviewStub}
      />,
    );

    const stub = screen.getByTestId('preview-stub');
    expect(JSON.parse(stub.getAttribute('data-widgets') ?? '[]')).toEqual([
      { jsx: '<span>keep me</span>', name: 'Card' },
    ]);
  });
});
