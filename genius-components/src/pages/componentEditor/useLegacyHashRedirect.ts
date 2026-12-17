import { useEffect } from 'react';
import { useNavigate } from 'react-router';

export const useLegacyHashRedirect = (): void => {
  const navigate = useNavigate();

  useEffect(() => {
    const rawHash = window.location.hash.replace(/^#/, '');

    if (!rawHash) return;

    let name: string;

    try {
      name = decodeURIComponent(rawHash);
    } catch {
      return;
    }

    window.history.replaceState(
      null,
      '',
      window.location.pathname + window.location.search,
    );

    void navigate(`/component-editor/${encodeURIComponent(name)}`, {
      replace: true,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- must run once on mount only, before the URL/hash could change again; navigate is stable per react-router
  }, []);
};
