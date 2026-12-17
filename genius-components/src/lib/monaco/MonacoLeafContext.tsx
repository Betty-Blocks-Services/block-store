import { useMemo, type ReactElement, type ReactNode } from 'react';

import {
  DEFAULT_MONACO_LEAF_COMPONENTS,
  MonacoLeafContext,
  type MonacoLeafComponents,
} from './monacoLeafSlots';

export interface MonacoLeafProviderProps {
  children: ReactNode;
  value: Partial<MonacoLeafComponents>;
}

export const MonacoLeafProvider = ({
  children,
  value,
}: MonacoLeafProviderProps): ReactElement => {
  const merged = useMemo<MonacoLeafComponents>(
    () => ({ ...DEFAULT_MONACO_LEAF_COMPONENTS, ...value }),
    [value],
  );

  return (
    <MonacoLeafContext.Provider value={merged}>
      {children}
    </MonacoLeafContext.Provider>
  );
};
