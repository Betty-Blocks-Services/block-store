import { afterEach, describe, expect, test } from 'bun:test';
import { cleanup, render } from '@testing-library/react';
import { Suspense, type ReactElement } from 'react';

import { EditorSkeleton } from '../EditorSkeleton';
import { MonacoLeafProvider } from '../MonacoLeafContext';
import { useMonacoLeaf } from '../monacoLeafSlots';

const StubMonacoEditor = (): ReactElement => <div data-testid="stub-editor" />;

const DefaultEditorProbe = (): ReactElement => {
  const { MonacoEditor } = useMonacoLeaf();

  return (
    <Suspense fallback={<EditorSkeleton />}>
      <MonacoEditor language="json" value="" />
    </Suspense>
  );
};

const DefaultDiffEditorProbe = (): ReactElement => {
  const { MonacoDiffEditor } = useMonacoLeaf();

  return (
    <Suspense fallback={<EditorSkeleton />}>
      <MonacoDiffEditor language="json" modified="" original="" />
    </Suspense>
  );
};

const SlotProbe = (): ReactElement => {
  const { MonacoDiffEditor, MonacoEditor } = useMonacoLeaf();

  return (
    <>
      <MonacoEditor language="json" value="" />
      <Suspense fallback={<EditorSkeleton />}>
        <MonacoDiffEditor language="json" modified="" original="" />
      </Suspense>
    </>
  );
};

afterEach(() => {
  cleanup();
});

describe('useMonacoLeaf default components', () => {
  test('renders the real lazy MonacoEditor skeleton fallback outside a provider', () => {
    const { container } = render(<DefaultEditorProbe />);

    expect(container.querySelector('.bg-surface-sunken')).not.toBeNull();
  });

  test('renders the real lazy MonacoDiffEditor skeleton fallback outside a provider', () => {
    const { container } = render(<DefaultDiffEditorProbe />);

    expect(container.querySelector('.bg-surface-sunken')).not.toBeNull();
  });
});

describe('MonacoLeafProvider overrides', () => {
  test('overrides only the given slot, leaving the other slot at its lazy default', () => {
    const { container, getByTestId } = render(
      <MonacoLeafProvider value={{ MonacoEditor: StubMonacoEditor }}>
        <SlotProbe />
      </MonacoLeafProvider>,
    );

    expect(getByTestId('stub-editor')).toBeDefined();
    expect(container.querySelector('.bg-surface-sunken')).not.toBeNull();
  });
});
