import path from 'node:path';
import { exists, mkdir, rm } from 'node:fs/promises';
import Bun, { Glob } from 'bun';
import prettier from 'prettier';

import template from '../store/components/template.json';
import type { DependencySpec } from './lib/dependencies/types';
import { transpileJsx } from './lib/transpile';
import type {
  PageVariable,
  Widget,
  WidgetMetadata,
  WidgetOptionsCategory,
  WidgetParam,
  WidgetType,
} from './shared/widget';

interface WidgetFile {
  category: string;
  dependencies?: DependencySpec[];
  description: string;
  displayName?: string;
  icon?: string;
  instructions?: string;
  metadata?: WidgetMetadata;
  name: string;
  optionsCategories?: WidgetOptionsCategory[];
  pagevariables?: Record<string, PageVariable>;
  params: WidgetParam[];
  prefab?: string;
  purpose?: string;
  tags?: string;
  triggers?: string[];
  type: WidgetType;
}

interface WidgetInput {
  category: string;
  dependencies?: string | DependencySpec[];
  description: string;
  displayName?: string;
  example?: string;
  icon?: string;
  instructions?: string;
  jss: string;
  jsx: string;
  metadata?: string | WidgetMetadata;
  name: string;
  optionsCategories?: string | WidgetOptionsCategory[];
  pagevariables?: string | Record<string, PageVariable>;
  params: string | WidgetParam[];
  prefab?: string;
  purpose?: string;
  tags?: string;
  triggers?: string | string[];
  type: WidgetType;
}

interface NativeWidget
  extends Omit<
    Widget,
    'dependencies' | 'optionsCategories' | 'params' | 'triggers'
  > {
  dependencies: DependencySpec[];
  optionsCategories: WidgetOptionsCategory[];
  params: WidgetParam[];
  transpiledJsx: string;
  triggers: string[];
}

const PUBLIC = 'public';
const STORE = 'store/components';

const scan = (pattern: string): AsyncIterableIterator<string> =>
  new Glob(pattern).scan({ cwd: STORE });

const read = (dir: string, file: string) => Bun.file(path.join(dir, file));

const write = async (
  dir: string,
  file: string,
  data: string,
): Promise<void> => {
  await Bun.write(path.join(dir, file), data);
};

const format = async (filePath: string, source: string): Promise<string> => {
  try {
    const config = await prettier.resolveConfig(filePath);
    return await prettier.format(source, { ...config, filepath: filePath });
  } catch {
    return source;
  }
};

const writeFormatted = async (
  dir: string,
  file: string,
  data: string,
): Promise<void> => {
  await write(dir, file, await format(path.join(dir, file), data));
};

const parseIfString = <T>(value: string | T): T =>
  typeof value === 'string' ? JSON.parse(value) : value;

const writeToFiles = async (widget: WidgetInput): Promise<void> => {
  const { jsx, jss, example, ...rest } = widget;
  const dir = path.join(STORE, rest.name);

  const json: WidgetFile = {
    ...rest,
    dependencies: parseIfString(rest.dependencies),
    metadata: rest.metadata ? parseIfString(rest.metadata) : template.metadata,
    optionsCategories: parseIfString(rest.optionsCategories),
    pagevariables: parseIfString(rest.pagevariables),
    params: parseIfString(rest.params),
    triggers: parseIfString(rest.triggers),
  };

  await mkdir(dir, { recursive: true });
  await writeFormatted(dir, 'widget.json', JSON.stringify(json, null, 2));
  await writeFormatted(dir, 'widget.jsx', jsx.replace('})();', '})()'));
  await writeFormatted(dir, 'widget.jss', jss);
  await writeFormatted(dir, 'example.jsx', example ?? '');
};

const writeToPublic = async (
  widgets?: Widget[] | NativeWidget[],
): Promise<void> => {
  const json = JSON.stringify(widgets ?? (await all()), null, 2);
  await write(PUBLIC, 'component-store.json', json);
};

const toNativeWidget = (widget: Widget): NativeWidget => ({
  ...widget,
  transpiledJsx: transpileJsx(widget.jsx),
  params: parseIfString<WidgetParam[]>(widget.params),
  triggers: parseIfString<string[]>(widget.triggers),
  optionsCategories: parseIfString<WidgetOptionsCategory[]>(
    widget.optionsCategories,
  ),
  dependencies: parseIfString<DependencySpec[]>(widget.dependencies),
});

export const build = async (): Promise<void> => {
  const widgets = (await all()).map(toNativeWidget);

  await writeToPublic(widgets);
};

export const all = async (): Promise<Widget[]> => {
  let migrated = false;
  const widgets: Widget[] = [];

  for await (const file of scan('*.json')) {
    const id = path.basename(file, '.json');
    const dir = path.join(STORE, id);

    if (id === 'template') continue;
    if (await exists(dir)) continue;

    console.log('Migrating', id);
    const legacyWidget: WidgetInput = await read(STORE, file).json();
    await writeToFiles(legacyWidget);
    migrated = true;
  }

  for await (const file of scan('*/widget.json')) {
    const id = path.dirname(file);
    const dir = path.join(STORE, id);

    const widgetFile: WidgetFile = await read(dir, 'widget.json').json();
    const {
      params,
      metadata,
      pagevariables,
      triggers,
      optionsCategories,
      dependencies,
      ...rest
    } = widgetFile;
    const jsx = await read(dir, 'widget.jsx').text();
    const jss = await read(dir, 'widget.jss').text();
    const example = await read(dir, 'example.jsx').text();

    const jsonPath = `${dir}.json`;
    if (await exists(jsonPath)) await Bun.file(jsonPath).delete();

    widgets.push({
      ...rest,
      params: JSON.stringify(params, null, 2),
      pagevariables: JSON.stringify(pagevariables ?? {}, null, 2),
      triggers: JSON.stringify(triggers ?? [], null, 2),
      optionsCategories: JSON.stringify(optionsCategories ?? [], null, 2),
      dependencies: JSON.stringify(dependencies ?? [], null, 2),
      jsx,
      jss,
      example,
      metadata: JSON.stringify(metadata, null, 2),
    });
  }

  const sorted = widgets.sort((a, b) => a.name.localeCompare(b.name));

  if (migrated || !(await exists(path.join(PUBLIC, 'component-store.json')))) {
    await writeToPublic(sorted);
  }

  return sorted;
};

export const create = async (name: string): Promise<Widget> => {
  const widget: Widget = {
    ...template,
    dependencies: JSON.stringify(template.dependencies ?? [], null, 2),
    example: `<${name} title="Yes, I'm awesome!" />`,
    metadata: JSON.stringify(template.metadata, null, 2),
    name,
    optionsCategories: JSON.stringify(
      template.optionsCategories ?? [],
      null,
      2,
    ),
    pagevariables: JSON.stringify(template.pagevariables, null, 2),
    params: JSON.stringify(template.params, null, 2),
    triggers: JSON.stringify([], null, 2),
    type: 'widget',
  };

  await writeToFiles(widget);
  await build();

  return widget;
};

export const update = async (
  previousName: string,
  widget: Widget,
): Promise<Widget | null> => {
  await writeToFiles(widget);

  if (previousName && previousName !== widget.name) {
    await rm(path.join(STORE, previousName), { recursive: true, force: true });
  }

  const widgets = await all();
  await writeToPublic(widgets.map(toNativeWidget));

  return widgets.find((candidate) => candidate.name === widget.name) ?? null;
};

export const toJSON = async (): Promise<NativeWidget[]> => {
  const widgets = await all();

  return widgets.map(toNativeWidget);
};
