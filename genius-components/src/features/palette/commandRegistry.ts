export type CommandSection = 'Actions' | 'Components';

export interface Command {
  enabled?: boolean;
  id: string;
  keywords?: string[];
  run: () => void;
  section: CommandSection;
  subtitle?: string;
  title: string;
}

const SECTION_ORDER: CommandSection[] = ['Components', 'Actions'];

export const matchesQuery = (command: Command, query: string): boolean => {
  const term = query.trim().toLowerCase();

  if (!term) return true;

  return [command.title, command.subtitle, ...(command.keywords ?? [])]
    .filter((value): value is string => Boolean(value))
    .some((value) => value.toLowerCase().includes(term));
};

export const groupCommandsBySection = (
  commands: Command[],
): [CommandSection, Command[]][] =>
  SECTION_ORDER.map((section): [CommandSection, Command[]] => [
    section,
    commands.filter((command) => command.section === section),
  ]).filter(([, sectionCommands]) => sectionCommands.length > 0);
