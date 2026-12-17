import { describe, expect, test } from 'bun:test';

import {
  groupCommandsBySection,
  matchesQuery,
  type Command,
} from '../commandRegistry';

const noop = (): void => undefined;

const makeCommand = (overrides: Partial<Command> = {}): Command => ({
  id: 'default-id',
  run: noop,
  section: 'Actions',
  title: 'Default title',
  ...overrides,
});

describe('matchesQuery', () => {
  test('an empty query matches every command', () => {
    expect(matchesQuery(makeCommand(), '')).toBe(true);
    expect(matchesQuery(makeCommand(), '   ')).toBe(true);
  });

  test('matches on the title, case-insensitively', () => {
    const command = makeCommand({ title: 'Rename Widget' });

    expect(matchesQuery(command, 'rename')).toBe(true);
    expect(matchesQuery(command, 'RENAME')).toBe(true);
  });

  test('matches on the subtitle when the title does not match', () => {
    const command = makeCommand({
      subtitle: 'Duplicate the active widget',
      title: 'Duplicate',
    });

    expect(matchesQuery(command, 'active widget')).toBe(true);
  });

  test('matches on keywords when title and subtitle do not match', () => {
    const command = makeCommand({
      keywords: ['clone', 'copy'],
      title: 'Duplicate',
    });

    expect(matchesQuery(command, 'clone')).toBe(true);
  });

  test('returns false when nothing matches', () => {
    const command = makeCommand({
      keywords: ['clone'],
      subtitle: 'Duplicate the active widget',
      title: 'Duplicate',
    });

    expect(matchesQuery(command, 'delete')).toBe(false);
  });

  test('ignores leading and trailing whitespace in the query', () => {
    const command = makeCommand({ title: 'Rename Widget' });

    expect(matchesQuery(command, '  rename  ')).toBe(true);
  });

  test('tolerates a command without a subtitle or keywords', () => {
    const command = makeCommand({
      keywords: undefined,
      subtitle: undefined,
      title: 'Rename Widget',
    });

    expect(matchesQuery(command, 'rename')).toBe(true);
    expect(matchesQuery(command, 'missing')).toBe(false);
  });
});

describe('groupCommandsBySection', () => {
  test('returns an empty array for no commands', () => {
    expect(groupCommandsBySection([])).toEqual([]);
  });

  test('orders sections as Components before Actions', () => {
    const commands = [
      makeCommand({ id: 'action-1', section: 'Actions' }),
      makeCommand({ id: 'widget-1', section: 'Components' }),
    ];

    const grouped = groupCommandsBySection(commands);

    expect(grouped.map(([section]) => section)).toEqual([
      'Components',
      'Actions',
    ]);
  });

  test('omits sections that have no commands', () => {
    const commands = [makeCommand({ id: 'action-1', section: 'Actions' })];

    const grouped = groupCommandsBySection(commands);

    expect(grouped).toEqual([['Actions', commands]]);
  });

  test('groups multiple commands under the same section together', () => {
    const commands = [
      makeCommand({ id: 'widget-1', section: 'Components' }),
      makeCommand({ id: 'widget-2', section: 'Components' }),
    ];

    const grouped = groupCommandsBySection(commands);

    expect(grouped).toEqual([['Components', commands]]);
  });
});
