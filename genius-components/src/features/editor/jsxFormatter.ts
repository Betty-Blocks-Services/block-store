import { AutoCompleter } from '@/lib/autocomplete';
import { getWidgetFormatter, type WidgetFormatter } from '@/lib/formatter';
import { useWidgetStore } from '@/stores/widgetStore';

const PSEUDO_COMPONENTS = ['Layout', 'ExistingLayout', 'Outlet'];

export const getJsxFormatter = (): WidgetFormatter => async (source) => {
  const componentNames = [
    ...useWidgetStore.getState().widgets.map(({ name }) => ({ name })),
    ...PSEUDO_COMPONENTS.map((name) => ({ name })),
  ];

  const autoCompleter = AutoCompleter(componentNames);
  const result = await autoCompleter.complete(source, false);
  const closed = typeof result === 'string' ? result : result.completed;

  const isSafeCompletion = closed.length >= source.length || !source.trim();
  const safe = closed.trim() && isSafeCompletion ? closed : source;

  const prettify = getWidgetFormatter('jsx');
  return prettify ? prettify(safe) : safe;
};
