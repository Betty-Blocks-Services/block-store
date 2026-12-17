import { useEffect, useRef, useState, type ReactElement } from 'react';
import { useCompletion } from '@ai-sdk/react';

import { Preview } from '@/lib/render';
import { useAutoComplete } from '@/lib/autocomplete';
import { useWidgetStore } from '@/stores/widgetStore';

const DEFAULT_EXAMPLE = '<></>';

const PANEL_WIDTH_CLASSES: Record<'closed' | 'open', string> = {
  closed: 'w-0',
  open: 'w-[750px]',
};

export const GeneratePage = (): ReactElement => {
  const widgets = useWidgetStore((state) => state.widgets);
  const load = useWidgetStore((state) => state.load);
  const autoComplete = useAutoComplete(widgets);

  const { completion, handleInputChange, handleSubmit, input, isLoading } =
    useCompletion({
      api: '/api/generate',
      streamProtocol: 'text',
      onError: (error) => {
        console.error('An error occurred:', error);
      },
    });

  const [isPanelOpen, setIsPanelOpen] = useState(true);
  const [example, setExample] = useState(DEFAULT_EXAMPLE);
  const outputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!completion) return undefined;

    let isCancelled = false;

    (async () => {
      try {
        const completed = await autoComplete(completion, true);
        if (isCancelled || typeof completed !== 'string') return;

        setExample(completed);

        const textarea = outputRef.current;
        if (textarea) {
          textarea.scrollTop = textarea.scrollHeight;
        }
      } catch (error) {
        console.error('Failed to auto-complete generated JSX:', error);
      }
    })();

    return () => {
      isCancelled = true;
    };
  }, [autoComplete, completion]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLFormElement>): void => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      handleSubmit(event);
    }
  };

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
          <form
            className="flex flex-col p-6"
            onKeyDown={handleKeyDown}
            onSubmit={handleSubmit}
          >
            <strong>Page Generation with Claude</strong>
            <textarea
              className="my-4 h-[10vh] w-full border border-border p-4"
              onChange={handleInputChange}
              placeholder="What kind of page do you want to generate?"
              value={input}
            />
            <button disabled={isLoading} type="submit">
              Generate
            </button>
            <textarea
              className="mt-8 h-[73vh] w-full border border-border p-4"
              readOnly
              ref={outputRef}
              value={example}
            />
          </form>
        )}
      </div>
      <div className="relative h-full overflow-auto [contain:layout_paint]">
        <Preview example={example} mode="prod" widgets={widgets} />
      </div>
    </div>
  );
};
