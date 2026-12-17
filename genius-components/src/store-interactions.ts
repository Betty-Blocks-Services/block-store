import path from 'node:path';
import { rm } from 'node:fs/promises';
import Bun, { Glob } from 'bun';

import { collapseFunction } from './collapseFunction';
import type { Interaction } from './shared/interaction';
import {
  omitInteractionIndex,
  sortInteractionsByOrder,
} from './shared/interactionOrder';

type InteractionFile = Omit<Interaction, 'function'>;

const PUBLIC = 'public';
const STORE = 'store/interactions';

const scan = (pattern: string): AsyncIterableIterator<string> =>
  new Glob(pattern).scan({ cwd: STORE });

const stripTrailingNewline = (text: string): string =>
  text.endsWith('\n') ? text.slice(0, -1) : text;

const writeToPublic = async (interactions?: Interaction[]): Promise<void> => {
  const list = interactions ?? (await all());
  const collapsed = sortInteractionsByOrder(list)
    .map(omitInteractionIndex)
    .map((interaction) => ({
      ...interaction,
      function: collapseFunction(interaction.function),
    }));
  const json = JSON.stringify(collapsed, null, 2);
  await Bun.write(path.join(PUBLIC, 'interactions.json'), json);
};

const writeToFiles = async (interaction: Interaction): Promise<void> => {
  const { function: fn, ...rest } = interaction;
  const dir = path.join(STORE, interaction.name);

  await Bun.write(
    path.join(dir, 'interaction.json'),
    JSON.stringify(rest, null, 2),
  );
  await Bun.write(path.join(dir, 'function.js'), `${fn}\n`);
};

export const build = async (): Promise<void> => {
  await writeToPublic(await all());
};

export const all = async (): Promise<Interaction[]> => {
  const interactions: Interaction[] = [];

  for await (const file of scan('*/interaction.json')) {
    const dir = path.join(STORE, path.dirname(file));
    const interactionFile: InteractionFile = await Bun.file(
      path.join(dir, 'interaction.json'),
    ).json();
    const { arguments: args, ...head } = interactionFile;
    const fn = stripTrailingNewline(
      await Bun.file(path.join(dir, 'function.js')).text(),
    );

    interactions.push({ ...head, function: fn, arguments: args });
  }

  return sortInteractionsByOrder(interactions);
};

export const create = async (name: string): Promise<Interaction> => {
  const interaction: Interaction = {
    version: '1.0',
    type: 'NATIVE',
    name,
    label: name,
    description: '',
    options: [],
    function: '() => {}',
    arguments: [],
  };

  await writeToFiles(interaction);
  await writeToPublic();

  return interaction;
};

export const update = async (
  previousName: string,
  interaction: Interaction,
): Promise<boolean> => {
  await writeToFiles(interaction);

  if (previousName && previousName !== interaction.name) {
    await rm(path.join(STORE, previousName), { recursive: true, force: true });
  }

  await writeToPublic();

  return true;
};
