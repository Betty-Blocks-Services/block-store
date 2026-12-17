import { useEffect, useState, type ReactElement } from 'react';
import { useParams, useSearchParams } from 'react-router';

import { Preview } from '@/lib/render';
import { useAutoComplete } from '@/lib/autocomplete';
import { useWidgetStore } from '@/stores/widgetStore';

const PLAYBACK_STEP = 25;
const PLAYBACK_INTERVAL_MS = 25;

export const AutoCompletePagePlayback = (): ReactElement | null => {
  const { page } = useParams();
  const [searchParams] = useSearchParams();
  const showRawCode = searchParams.has('code');

  const widgets = useWidgetStore((state) => state.widgets);
  const load = useWidgetStore((state) => state.load);
  const autoComplete = useAutoComplete(widgets);

  const [code, setCode] = useState('');
  const [completedCode, setCompletedCode] = useState('');

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!page) return undefined;

    let isCancelled = false;
    let intervalId: ReturnType<typeof setInterval> | undefined;

    (async () => {
      try {
        const response = await fetch(`/pages/${page}.jsx`);
        const fullCode = await response.text();
        if (isCancelled) return;

        let pos = 0;
        let latestRequestId = 0;
        let isRequestInFlight = false;

        intervalId = setInterval(() => {
          if (pos >= fullCode.length) {
            clearInterval(intervalId);
            return;
          }

          const fragment = fullCode.slice(0, pos);
          setCode(fragment);
          pos += PLAYBACK_STEP;

          if (isRequestInFlight) return;

          latestRequestId += 1;
          const requestId = latestRequestId;
          isRequestInFlight = true;

          autoComplete(fragment, true)
            .then((completed) => {
              const isLatestRequest = requestId === latestRequestId;

              if (
                !isCancelled &&
                isLatestRequest &&
                typeof completed === 'string' &&
                completed
              ) {
                setCompletedCode(completed);
              }
            })
            .catch((error: unknown) => {
              console.error('Failed to auto-complete fragment:', error);
            })
            .finally(() => {
              isRequestInFlight = false;
            });
        }, PLAYBACK_INTERVAL_MS);
      } catch (error) {
        console.error(`Failed to load /pages/${page}.jsx:`, error);
      }
    })();

    return () => {
      isCancelled = true;
      clearInterval(intervalId);
    };
  }, [autoComplete, page]);

  if (!completedCode) {
    return null;
  }

  if (showRawCode) {
    return (
      <div className="flex h-screen bg-surface text-text">
        <div className="flex flex-1 flex-col p-6">
          <strong>JSX</strong>
          <textarea
            className="mt-6 flex-1 border border-border bg-surface p-6 text-text [font-family:monospace]"
            readOnly
            value={code}
          />
        </div>
        <div className="flex flex-1 flex-col p-6">
          <strong>Autocompleted</strong>
          <textarea
            className="mt-6 flex-1 border border-border bg-surface p-6 text-text [font-family:monospace]"
            readOnly
            value={completedCode}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-screen overflow-auto bg-surface [contain:layout_paint]">
      <Preview example={completedCode} widgets={widgets} />
    </div>
  );
};
