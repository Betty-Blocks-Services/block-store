import { format } from 'prettier/standalone';
import babelPlugin from 'prettier/plugins/babel';
import estreePlugin from 'prettier/plugins/estree';

import prettierrc from '../../../store/components/.prettierrc?raw';

export type WidgetFormatterKey =
  | 'jsx'
  | 'example'
  | 'prefab'
  | 'jss'
  | 'params'
  | 'metadata'
  | 'pagevariables'
  | 'triggers'
  | 'optionsCategories'
  | 'dependencies';

export type WidgetFormatter = (source: string) => Promise<string>;

const KEY_FILES: Record<WidgetFormatterKey, string> = {
  jsx: '*.jsx',
  example: '*.jsx',
  prefab: '*.jsx',
  jss: '*.jss',
  params: '*.json',
  metadata: '*.json',
  pagevariables: '*.json',
  triggers: '*.json',
  optionsCategories: '*.json',
  dependencies: '*.json',
};

interface PrettierOverride {
  files: string;
  options: Record<string, unknown>;
}

interface PrettierConfig {
  overrides?: PrettierOverride[];
  [key: string]: unknown;
}

const parsedPrettierrc: PrettierConfig = JSON.parse(prettierrc);
const { overrides = [], ...baseOptions } = parsedPrettierrc;

const overridesByFile: Record<
  string,
  Record<string, unknown>
> = Object.fromEntries(overrides.map(({ files, options }) => [files, options]));

const stripTrailingSemicolon = (source: string): string =>
  source.replace(/;\s*$/, '');

const formatWith =
  (options: Record<string, unknown>): WidgetFormatter =>
  async (source: string) => {
    try {
      return await format(stripTrailingSemicolon(source), {
        ...baseOptions,
        ...options,
        plugins: [babelPlugin, estreePlugin],
      });
    } catch {
      return source;
    }
  };

export const getWidgetFormatter = (
  key: WidgetFormatterKey,
): WidgetFormatter | undefined => {
  const options = overridesByFile[KEY_FILES[key]];
  return options ? formatWith(options) : undefined;
};
