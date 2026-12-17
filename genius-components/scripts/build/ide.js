import { visitJSX } from './jsx.js';
import { stringifyProps } from './utils.js';
import { convertToPrefabs } from './prefabs.js';

export const parseRawToIDE = (rawComponent, styleId, blueprintsLibrary) => {
  const { name, category, description, example, icon, prefab, dependencies } =
    rawComponent;
  const SKIPPED_ELEMENT = 'SKIPPED';

  let jsx;

  if (prefab) {
    jsx = prefab.replace(/pagevariables\.[a-zA-Z_$][a-zA-Z0-9_$]*/g, 'null');
  } else {
    let properties = {};

    visitJSX(example, ({ component, props }) => {
      if (component === name) {
        properties = Object.fromEntries(
          Object.entries(props).filter(
            ([, value]) => value !== SKIPPED_ELEMENT,
          ),
        );
      }
      return SKIPPED_ELEMENT;
    });

    jsx = `<${name} ${stringifyProps(properties)}/>`;
  }

  const {
    component: { styleReference, ...component },
    componentBlueprints,
  } = convertToPrefabs({
    blueprintsLibrary,
    escapeValues: false,
    jsx,
    styleId,
  });

  const blueprintOptions = blueprintsLibrary[name]?.options ?? [];

  const safeOptions = (component.options ?? []).flatMap((option) => {
    if (!option) return [];
    const blueprint = blueprintOptions.find(
      (blueprintOption) => blueprintOption.key === option.key,
    );
    if (blueprint?.preserveBlueprintValue) {
      return [{ ...option, value: blueprint.value }];
    }
    return [option];
  });

  const toStyle = (node) => {
    const { styleReference, descendants, ...rest } = node;
    const styling = styleReference?.overwrite?.text?.styling;
    return {
      ...rest,
      ...(styling && styling.trim() !== '{}'
        ? { style: { overwrite: { styling } } }
        : {}),
      descendants: (descendants ?? []).flatMap((child) =>
        child ? [toStyle(child)] : [],
      ),
    };
  };

  const rootStyling = styleReference?.overwrite?.text?.styling;

  const structure = [
    {
      ...component,
      ...(rootStyling && rootStyling.trim() !== '{}'
        ? { style: { overwrite: { styling: rootStyling } } }
        : {}),
      descendants: (component.descendants ?? []).flatMap((child) =>
        child ? [toStyle(child)] : [],
      ),
      options: safeOptions,
    },
  ];

  return {
    prefab: {
      name,
      category,
      dependencies,
      description,
      example,
      icon,
      interactions: [],
      structure,
      styleReferences: [],
      styles: [],
    },
    templates: componentBlueprints,
  };
};
