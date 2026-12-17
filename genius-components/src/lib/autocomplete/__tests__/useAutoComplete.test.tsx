import { describe, expect, test } from 'bun:test';
import { renderHook } from '@testing-library/react';

import type { Widget } from '@/shared';
import { useAutoComplete } from '../useAutoComplete';

const buildWidget = (overrides: Partial<Widget> = {}): Widget => ({
  category: 'General',
  dependencies: '[]',
  description: '',
  jss: '{}',
  jsx: '<div />',
  metadata: '{}',
  name: 'Foo',
  optionsCategories: '[]',
  pagevariables: '{}',
  params: '[]',
  triggers: '[]',
  type: 'component',
  ...overrides,
});

describe('useAutoComplete memoization (actual contract: a plain useMemo keyed on the widgets reference, no debounce)', () => {
  test('returns the same complete function across a re-render when the widgets array reference is unchanged', () => {
    const widgets = [buildWidget()];
    const { rerender, result } = renderHook(() => useAutoComplete(widgets));

    const first = result.current;
    rerender();

    expect(result.current).toBe(first);
  });

  test('returns a new complete function once the widgets array reference changes, even with identical content', () => {
    const { rerender, result } = renderHook(
      ({ widgets }: { widgets: Widget[] }) => useAutoComplete(widgets),
      { initialProps: { widgets: [buildWidget()] } },
    );

    const first = result.current;
    rerender({ widgets: [buildWidget()] });

    expect(result.current).not.toBe(first);
  });
});

describe('useAutoComplete completion behavior', () => {
  test('completes a partial tag name against a widget from the given widgets list', async () => {
    const { result } = renderHook(() => useAutoComplete([buildWidget()]));

    await expect(result.current('<Fo')).resolves.toBe('<Foo/>');
  });

  test('also accepts the built-in pseudo components (Layout, ExistingLayout, Outlet) alongside real widgets', async () => {
    const { result } = renderHook(() => useAutoComplete([]));

    await expect(result.current('<Layout')).resolves.toBe('<Layout/>');
    await expect(result.current('<ExistingLayout')).resolves.toBe(
      '<ExistingLayout/>',
    );
    await expect(result.current('<Outlet')).resolves.toBe('<Outlet/>');
  });

  test('the function returned after unmount still resolves normally (no unmount-triggered cancellation exists)', async () => {
    const { result, unmount } = renderHook(() =>
      useAutoComplete([buildWidget()]),
    );
    const complete = result.current;

    unmount();

    await expect(complete('<Fo')).resolves.toBe('<Foo/>');
  });
});

describe('useAutoComplete concurrent-call behavior (no debounce/cancellation: every call runs to completion independently)', () => {
  test('two calls issued back-to-back both resolve with their own independent completion, neither cancels the other', async () => {
    const { result } = renderHook(() =>
      useAutoComplete([buildWidget(), buildWidget({ name: 'Bar' })]),
    );

    const [first, second] = await Promise.all([
      result.current('<Foo'),
      result.current('<Bar'),
    ]);

    expect(first).toBe('<Foo/>');
    expect(second).toBe('<Bar/>');
  });
});

describe('useAutoComplete error-path behavior (no internal try/catch beyond what AutoCompleter itself does)', () => {
  test('an unparsable completion with prettify requested falls back to the raw completed string instead of throwing or rejecting', async () => {
    const { result } = renderHook(() => useAutoComplete([]));

    await expect(result.current('{ a: 1, b: 2', true)).resolves.toBe(
      '{ a: 1, b: 2}',
    );
  });
});
