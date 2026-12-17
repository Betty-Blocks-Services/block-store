import { useMemo } from 'react';

import type { Widget } from '../../shared/widget';
import { AutoCompleter } from './AutoCompleter';
import type { AutoCompleteState, AutoCompleteStatefulResult } from './types';

export type AutoComplete = (
  jsx: string,
  prettify?: boolean,
  state?: AutoCompleteState,
) => Promise<string | AutoCompleteStatefulResult>;

const PSEUDO_COMPONENTS = [
  { name: 'Layout' },
  { name: 'ExistingLayout' },
  { name: 'Outlet' },
];

export const useAutoComplete = (widgets: Widget[]): AutoComplete => {
  const autoCompleter = useMemo(
    () => AutoCompleter([...widgets, ...PSEUDO_COMPONENTS]),
    [widgets],
  );

  return autoCompleter.complete;
};
