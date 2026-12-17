import type { ReactElement, ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { useUiStore } from '@/stores/uiStore';
import {
  DarkModeIcon,
  IconButton,
  LightModeIcon,
  MenuIcon,
  MenuOpenIcon,
  Tooltip,
} from '@/ui';
import { ModeSwitch } from './ModeSwitch';
import { resolveActiveMode, routeForMode, type AppMode } from './shellNav';

export interface AppHeaderProps {
  actions?: ReactNode;
  isRailCollapsed: boolean;
  onToggleRail: () => void;
}

const MODE_TITLES: Record<AppMode, string> = {
  components: 'Component Editor',
  interactions: 'Interaction Editor',
};

export const AppHeader = ({
  actions,
  isRailCollapsed,
  onToggleRail,
}: AppHeaderProps): ReactElement => {
  const theme = useUiStore((state) => state.theme);
  const toggleTheme = useUiStore((state) => state.toggleTheme);

  const location = useLocation();
  const navigate = useNavigate();

  const activeMode = resolveActiveMode(location.pathname);

  return (
    <header className="flex items-center justify-between border-b border-chrome-line bg-chrome px-[1.25rem] py-5">
      <div className="flex items-center gap-5">
        <Tooltip
          placement="bottom-start"
          title={isRailCollapsed ? 'Expand rail' : 'Collapse rail'}
        >
          <IconButton
            aria-label={isRailCollapsed ? 'Expand rail' : 'Collapse rail'}
            onClick={(event) => {
              onToggleRail();
              event.currentTarget.blur();
            }}
            size="small"
            tone="chrome"
          >
            {isRailCollapsed ? <MenuIcon /> : <MenuOpenIcon />}
          </IconButton>
        </Tooltip>
        <h1 className="m-0 text-lg font-semibold text-on-chrome">
          {MODE_TITLES[activeMode]}
        </h1>
        <ModeSwitch
          activeMode={activeMode}
          onSelect={(mode) => void navigate(routeForMode(mode))}
        />
      </div>

      <div className="flex items-center gap-4">
        {actions}

        <button
          aria-checked={theme === 'dark'}
          aria-label="Dark mode"
          className="group relative inline-flex h-[30px] w-[58px] cursor-pointer items-center justify-between rounded-full border border-chrome-line bg-chrome-hover px-1 hover:border-on-chrome-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          onClick={toggleTheme}
          role="switch"
          type="button"
        >
          <span className="pointer-events-none absolute left-[3px] top-[3px] z-0 h-7 w-7 rounded-full bg-accent transition-transform duration-[180ms] ease-[ease] group-aria-checked:translate-x-[26px] motion-reduce:transition-none" />
          <LightModeIcon className="relative z-10 flex h-7 w-7 items-center justify-center text-lg text-on-chrome-secondary transition-colors duration-[180ms] ease-[ease] group-aria-[checked=false]:text-accent-contrast" />
          <DarkModeIcon className="relative z-10 flex h-7 w-7 items-center justify-center text-lg text-on-chrome-secondary transition-colors duration-[180ms] ease-[ease] group-aria-checked:text-accent-contrast" />
        </button>
      </div>
    </header>
  );
};
