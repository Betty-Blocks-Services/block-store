import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { cleanup, render, screen } from '@testing-library/react';

import { useEditorStore } from '@/stores/editorStore';
import { useEditorUiStore } from '@/stores/editorUiStore';
import type { Widget } from '@/shared';
import { DataTab } from '../DataTab';

const buildWidget = (overrides: Partial<Widget> = {}): Widget => ({
  category: 'General',
  dependencies: '[]',
  description: '',
  jss: '{}',
  jsx: '<div />',
  metadata: '{}',
  name: 'Form',
  optionsCategories: '[]',
  pagevariables: '{}',
  params: '[]',
  triggers: '[]',
  type: 'component',
  ...overrides,
});

const seedStore = (widget: Widget): void => {
  useEditorStore.setState({
    dirty: false,
    draft: widget,
    pristine: widget,
    selectedName: widget.name,
  });
};

beforeEach(() => {
  useEditorStore.setState({
    dirty: false,
    draft: null,
    pristine: null,
    selectedName: null,
    switchCount: 0,
  });
  useEditorUiStore.setState({
    activeTab: 'data',
    codeSubTab: 'jss',
    focusRequest: null,
    previewSourceOverride: null,
    rightPaneView: 'playground',
  });
});

afterEach(() => {
  cleanup();
});

describe('DataTab', () => {
  test('renders the Triggers section above the Page Variables section', () => {
    const widget = buildWidget({
      pagevariables: JSON.stringify({ counter: { kind: 'NUMBER', name: '' } }),
      triggers: JSON.stringify(['Click']),
    });
    seedStore(widget);

    render(<DataTab draft={widget} />);

    expect(screen.getByText('Triggers')).toBeDefined();
    expect(screen.getByText('Click')).toBeDefined();
    expect(screen.getByText('Page Variables')).toBeDefined();
    expect(screen.getByLabelText('Key')).toHaveProperty('value', 'counter');

    const headings = screen.getAllByRole('heading', { level: 3 });
    expect(headings.map((heading) => heading.textContent)).toEqual([
      'Triggers',
      'Page Variables',
    ]);
  });

  test('renders both sections empty state when the draft has no triggers or page variables', () => {
    const widget = buildWidget();
    seedStore(widget);

    render(<DataTab draft={widget} />);

    expect(screen.getByText('No triggers yet')).toBeDefined();
    expect(screen.getByText('No page variables yet')).toBeDefined();
  });
});
