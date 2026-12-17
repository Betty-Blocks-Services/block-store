import { describe, expect, test } from 'bun:test';

import { useWidgetStore } from '@/stores/widgetStore';
import { getJsxFormatter } from '../jsxFormatter';

describe('getJsxFormatter: safe auto-completion is applied and prettified', () => {
  test('an unclosed tag is closed and prettified', async () => {
    const result = await getJsxFormatter()('<Outlet');

    expect(result).toBe('<Outlet />');
  });

  test('a widget name from the store is available for completion', async () => {
    useWidgetStore.setState({ widgets: [{ name: 'MyWidget' } as never] });

    const result = await getJsxFormatter()('<MyWid');

    expect(result).toBe('<MyWidget />');

    useWidgetStore.setState({ widgets: [] });
  });
});

describe('getJsxFormatter: unsafe completion falls back to the original source', () => {
  test('trailing content the completer cannot consume is left untouched', async () => {
    const source = '<div>hi</div> } garbage {{{';

    const result = await getJsxFormatter()(source);

    expect(result).toBe(source);
  });
});

describe('getJsxFormatter: blank input', () => {
  test('whitespace-only source yields an empty result', async () => {
    const result = await getJsxFormatter()('   ');

    expect(result).toBe('');
  });

  test('empty source yields an empty result', async () => {
    const result = await getJsxFormatter()('');

    expect(result).toBe('');
  });
});
