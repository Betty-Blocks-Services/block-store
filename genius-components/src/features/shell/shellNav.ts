export type AppMode = 'components' | 'interactions';

const MODE_ROUTES: Record<AppMode, string> = {
  components: '/component-editor',
  interactions: '/interaction-editor',
};

export const resolveActiveMode = (pathname: string): AppMode =>
  pathname.startsWith('/interaction-editor') ? 'interactions' : 'components';

export const routeForMode = (mode: AppMode): string => MODE_ROUTES[mode];
