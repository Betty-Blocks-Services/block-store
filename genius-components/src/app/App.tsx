import type { JSX } from 'react';
import { RouterProvider } from 'react-router/dom';

import { router } from './router';
import { useAppInit } from './useAppInit';

import './tailwind.css';
import './theme.css';

export const App = (): JSX.Element => {
  useAppInit();

  return <RouterProvider router={router} />;
};
