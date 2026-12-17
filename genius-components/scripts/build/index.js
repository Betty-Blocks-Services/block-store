import path from 'node:path';
import Bun from 'bun';

import { toJSON } from '../../src/store';
import { parseRawToBlueprintInput } from './blueprint.js';
import { parseRawToIDE } from './ide.js';
import { compactComponent } from './compact.js';

const PUBLIC = 'public';

const HIDDEN_COMPONENTS = [
  'Each',
  'HolyGrailPageLayoutContainer',
  'Outlet',
  'SimpleChart',
];

const parseMetadata = ({ metadata }) => {
  if (!metadata) {
    return {};
  }
  return typeof metadata === 'string' ? JSON.parse(metadata) : metadata;
};

export const isHidden = (rawComponent) =>
  HIDDEN_COMPONENTS.includes(rawComponent.name) ||
  parseMetadata(rawComponent).hidden === true;

export const toComponentsJSON = (rawComponents) => {
  const styleId = '';

  const components = rawComponents.filter(
    (rawComponent) =>
      rawComponent.type === 'component' && !isHidden(rawComponent),
  );

  const library = Object.fromEntries(
    components.map((rawComponent) => [
      rawComponent.name,
      parseRawToBlueprintInput(rawComponent),
    ]),
  );

  const ideComponents = components.map((rawComponent) =>
    parseRawToIDE(rawComponent, styleId, library),
  );

  return {
    prefabs: ideComponents.map(({ prefab }) => prefab),
    templates: ideComponents.flatMap(({ templates }) => templates),
  };
};

export const toComponentsFile = (rawComponents) => {
  const compacted = rawComponents.map(compactComponent);
  return {
    components: compacted,
    ...toComponentsJSON(compacted),
  };
};

export const build = async () => {
  const rawComponents = await toJSON();
  const { components, prefabs, templates } = toComponentsFile(rawComponents);

  await Bun.write(
    path.join(PUBLIC, 'components.json'),
    JSON.stringify({ components, prefabs, templates }, null, 2),
  );
};
