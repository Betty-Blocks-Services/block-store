import { useLocation, useNavigationType } from 'react-router';
import type { LocationRecorder } from './locationRecorder';

export const LocationProbe = ({
  recorder: recorderRef,
}: {
  recorder: LocationRecorder;
}): null => {
  const location = useLocation();
  const navigationType = useNavigationType();

  recorderRef.current = { location, navigationType };

  return null;
};
