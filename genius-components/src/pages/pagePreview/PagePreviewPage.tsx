import { useEffect, useState, type ReactElement } from 'react';
import { useParams } from 'react-router';

import { Preview } from '@/lib/render';
import { useAutoComplete } from '@/lib/autocomplete';
import { useWidgetStore } from '@/stores/widgetStore';

const DEFAULT_EXAMPLE = '<></>';

const PANEL_WIDTH_CLASSES: Record<'closed' | 'open', string> = {
  closed: 'w-0',
  open: 'w-[750px]',
};

export const PagePreviewPage = (): ReactElement => {
  const { page } = useParams();

  const widgets = useWidgetStore((state) => state.widgets);
  const load = useWidgetStore((state) => state.load);
  const autoComplete = useAutoComplete(widgets);

  const [isPanelOpen, setIsPanelOpen] = useState(true);
  const [code, setCode] = useState('');
  const [example, setExample] = useState(DEFAULT_EXAMPLE);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!code) return undefined;

    let isCancelled = false;

    (async () => {
      try {
        const completed = await autoComplete(code, true);
        if (!isCancelled && typeof completed === 'string') {
          setExample(completed);
        }
      } catch (error) {
        console.error('Failed to auto-complete page draft:', error);
      }
    })();

    return () => {
      isCancelled = true;
    };
  }, [autoComplete, code]);

  useEffect(() => {
    const path = page ? `/pages/${page}.jsx` : '/pages/example.jsx';

    let isCancelled = false;

    fetch(path)
      .then((response) => response.text())
      .then((text) => {
        if (isCancelled) return;

        if (page) {
          setExample(text);
          return;
        }
        setCode(text);
      })
      .catch((error) => {
        console.error(`Failed to load ${path}:`, error);
      });

    return () => {
      isCancelled = true;
    };
  }, [page]);

  return (
    <div className="relative h-screen bg-surface">
      <div
        className={`fixed right-0 top-0 z-[9999999] h-screen border-l border-border bg-surface p-2 text-text shadow-panel transition-[width] duration-300 ease-in-out ${PANEL_WIDTH_CLASSES[isPanelOpen ? 'open' : 'closed']}`}
      >
        <button
          className="absolute left-[-20px] top-[19px] w-[20px] cursor-pointer border-none bg-text-secondary pb-1 text-center text-accent-contrast"
          onClick={() => setIsPanelOpen((previous) => !previous)}
          type="button"
        >
          {isPanelOpen ? '»' : '«'}
        </button>
        {isPanelOpen && (
          <div className="p-5">
            <strong>Preview Example</strong>
            <textarea
              className="my-4 h-[92.5vh] w-full border border-border p-4"
              onChange={(event) => setCode(event.target.value)}
              placeholder="What kind of page do you want to generate?"
              value={code}
            />
          </div>
        )}
      </div>
      <div className="relative h-full overflow-auto [contain:layout_paint]">
        <Preview example={example} widgets={widgets} />
      </div>
    </div>
  );
};
