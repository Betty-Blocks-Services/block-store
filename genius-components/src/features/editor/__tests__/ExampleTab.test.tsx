import type { ComponentType } from 'react';
import { afterEach, describe, expect, test } from 'bun:test';
import { cleanup, render, screen } from '@testing-library/react';
import type { EditorProps } from '@monaco-editor/react';

import { MonacoLeafProvider } from '@/lib/monaco';
import type { Widget } from '@/shared';
import { ExampleTab } from '../ExampleTab';

interface StubMonacoEditorProps {
  language: string;
  value: string;
}

const StubMonacoEditor = (({ language, value }: StubMonacoEditorProps) => (
  <div data-language={language} data-testid="monaco-stub">
    {value}
  </div>
)) as ComponentType<EditorProps>;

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

afterEach(() => {
  cleanup();
});

describe('ExampleTab', () => {
  test('renders the inline code editor wired to the example field as javascript', () => {
    const widget = buildWidget({ example: 'const value = 1;' });

    render(
      <MonacoLeafProvider value={{ MonacoEditor: StubMonacoEditor }}>
        <ExampleTab draft={widget} />
      </MonacoLeafProvider>,
    );

    const stub = screen.getByTestId('monaco-stub');
    expect(stub.getAttribute('data-language')).toBe('javascript');
    expect(stub.textContent).toBe('const value = 1;');
    expect(screen.getByText('Example')).toBeDefined();
  });
});
