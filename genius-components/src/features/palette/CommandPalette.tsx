import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
} from 'react';
import { createPortal } from 'react-dom';

import { usePaletteStore, type PaletteMode } from '@/stores/paletteStore';
import {
  groupCommandsBySection,
  matchesQuery,
  type Command,
  type CommandSection,
} from './commandRegistry';
import { useCommands } from './useCommands';

const SECTION_BY_MODE: Record<Exclude<PaletteMode, null>, CommandSection> = {
  action: 'Actions',
  search: 'Components',
};

const PLACEHOLDER_BY_MODE: Record<Exclude<PaletteMode, null>, string> = {
  action: 'Run an action…',
  search: 'Jump to a component…',
};

const HINT_BY_MODE: Record<Exclude<PaletteMode, null>, string> = {
  action: 'Ctrl ⇧ K',
  search: 'Ctrl K',
};

export const CommandPalette = (): ReactElement | null => {
  const mode = usePaletteStore((state) => state.mode);
  const close = usePaletteStore((state) => state.close);

  const commands = useCommands();

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);

  const isOpen = mode !== null;

  const scopedCommands = useMemo(
    () =>
      mode === null
        ? []
        : commands.filter(
            (command) => command.section === SECTION_BY_MODE[mode],
          ),
    [commands, mode],
  );

  const filteredCommands = useMemo(
    () => scopedCommands.filter((command) => matchesQuery(command, query)),
    [scopedCommands, query],
  );

  const sections = useMemo(
    () => groupCommandsBySection(filteredCommands),
    [filteredCommands],
  );

  const commandIndexById = useMemo(
    () =>
      new Map(filteredCommands.map((command, index) => [command.id, index])),
    [filteredCommands],
  );

  const clampedActiveIndex = Math.min(
    activeIndex,
    Math.max(filteredCommands.length - 1, 0),
  );

  useEffect(() => {
    if (!isOpen) return;

    setQuery('');
    setActiveIndex(0);
    inputRef.current?.focus();
  }, [isOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!mode) return null;

  const runCommand = (command: Command): void => {
    if (command.enabled === false) return;

    command.run();
    close();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((index) =>
        Math.min(index + 1, filteredCommands.length - 1),
      );
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
      return;
    }

    if (event.key !== 'Enter') return;

    event.preventDefault();
    const command = filteredCommands[clampedActiveIndex];
    if (command) runCommand(command);
  };

  return createPortal(
    <div
      aria-modal="true"
      className="fixed inset-0 z-[999999] flex items-start justify-center bg-overlay pt-[12vh]"
      onClick={close}
      onKeyDown={handleKeyDown}
      role="presentation"
    >
      <div
        className="flex max-h-[60vh] w-[min(560px,90vw)] flex-col overflow-hidden rounded-md border border-border bg-surface text-text shadow-overlay"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
      >
        <div className="flex items-center gap-4 border-b border-border px-6 py-5">
          <input
            autoComplete="off"
            className="flex-1 border-0 bg-transparent text-lg text-text outline-none placeholder:text-text-secondary"
            onChange={(event) => setQuery(event.target.value)}
            placeholder={PLACEHOLDER_BY_MODE[mode]}
            ref={inputRef}
            type="text"
            value={query}
          />
          <span className="rounded-sm border border-border px-3 py-1 text-xs text-text-secondary">
            {HINT_BY_MODE[mode]}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto py-3">
          {sections.length === 0 && (
            <div className="p-6 text-center text-base text-text-secondary">
              No matches
            </div>
          )}

          {sections.map(([section, sectionCommands]) => (
            <div key={section}>
              <div className="px-6 pt-3 pb-2 text-xs font-semibold tracking-[0.04em] text-text-secondary uppercase">
                {section}
              </div>

              {sectionCommands.map((command) => {
                const index = commandIndexById.get(command.id) ?? -1;
                const isDisabled = command.enabled === false;
                const isActive = index === clampedActiveIndex;

                return (
                  <div
                    className={`flex cursor-pointer flex-col px-6 py-4 ${
                      isActive ? 'bg-surface-alt' : ''
                    } ${isDisabled ? 'cursor-not-allowed opacity-50' : ''}`}
                    key={command.id}
                    onClick={() => runCommand(command)}
                    onMouseEnter={() => setActiveIndex(index)}
                  >
                    <span className="text-base">{command.title}</span>
                    {command.subtitle && (
                      <span className="text-xs text-text-secondary">
                        {command.subtitle}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        <div className="flex gap-6 border-t border-border px-6 py-4 text-xs text-text-secondary">
          <span>↑↓ navigate</span>
          <span>↵ select</span>
          <span>esc close</span>
        </div>
      </div>
    </div>,
    document.body,
  );
};
