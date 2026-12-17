import type { Location, NavigationType } from 'react-router';

export interface LocationSnapshot {
  location: Location;
  navigationType: NavigationType;
}

export interface LocationRecorder {
  current: LocationSnapshot | null;
}

export const createLocationRecorder = (): LocationRecorder => ({
  current: null,
});
