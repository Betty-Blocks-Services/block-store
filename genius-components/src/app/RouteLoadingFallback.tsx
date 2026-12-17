import type { ReactElement } from 'react';

import { Spinner } from '@/ui';

export const RouteLoadingFallback = (): ReactElement => (
  <div className="flex h-screen w-screen items-center justify-center">
    <Spinner />
  </div>
);
