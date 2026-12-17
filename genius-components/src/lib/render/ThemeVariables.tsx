import type { ReactElement, ReactNode } from 'react';

import { flattenTheme } from './flattenTheme';

export interface ThemeVariablesProps {
  children?: ReactNode;
  prefix?: string;
  theme: Record<string, unknown>;
}

export const ThemeVariables = ({
  children,
  prefix = '--',
  theme,
}: ThemeVariablesProps): ReactElement => {
  const cssVariables = flattenTheme(theme, prefix);

  return <div style={cssVariables}>{children}</div>;
};
