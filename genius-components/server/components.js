import crypto from 'node:crypto';
import ts from 'typescript';

// ---------------------------------------------------------------------------
// Utilities (ported from betty-genius src/utils.ts)
// ---------------------------------------------------------------------------

export const uuid = () => crypto.randomUUID().replace(/-/g, '');

export const humanize = (name) =>
  name
    .replace(/([A-Z])/g, (c) => `-${c.toLowerCase()}`)
    .replace(/^-/, '')
    .replace(/-/g, ' ')
    .replace(/^./, (c) => c.toUpperCase());

export const addIndex = (value, additional = {}) =>
  value.map((child, index) => ({ ...(child ?? {}), ...additional, index }));

export const callChildren = (children) =>
  children.map((child) => (child instanceof Function ? child() : child));

export const deepClone = (value) => JSON.parse(JSON.stringify(value));

export const stringify = (value) => {
  if (typeof value === 'string') {
    try {
      JSON.parse(value);
      return value;
    } catch {}
  }
  return JSON.stringify(value);
};

export const stringifyProps = (props) =>
  Object.entries(props)
    .map(([key, value]) => {
      if (typeof value === 'undefined') return;
      let stringified = stringify(value);
      if (!stringified.startsWith('"')) {
        stringified = `{${stringified}}`;
      }
      return `${key}=${stringified}`;
    })
    .filter(Boolean)
    .join(' ');

export const stripEmojis = (str) =>
  str.replace(/[\u{1F000}-\u{1F9FF}\u{2600}-\u{27BF}]/gu, '');

export const toCssProperty = (key) => {
  if (key.match(/^[a-zA-Z]+$/)) {
    return key.replace(/([A-Z])/g, '-$1').toLowerCase();
  }
  return key;
};

export const visitJSX = (jsx, createElement) => {
  const { outputText } = ts.transpileModule(jsx, {
    compilerOptions: {
      jsx: ts.JsxEmit.React,
      jsxFactory: 'createElement',
      jsxFragmentFactory: 'Fragment',
      module: ts.ModuleKind.None,
      target: ts.ScriptTarget.ESNext,
    },
  });

  const js = outputText
    .replaceAll(/createElement\((\w+)(?=\s*,)/g, '() => createElement("$1"')
    .trim()
    .replace(/;+\s*$/, '');

  const lastSemicolon = js.lastIndexOf(';');
  const fnBody =
    lastSemicolon === -1
      ? `return (${js})`
      : `${js.slice(0, lastSemicolon + 1)}\nreturn (${js.slice(lastSemicolon + 1).trim()})`;

  const fn = new Function('createElement', fnBody);

  return fn((component, props, nested, ...rest) =>
    createElement({
      children: [nested, ...rest].flat().filter(Boolean),
      component,
      props: props ?? {},
    }),
  )();
};

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

export const HIDDEN_COMPONENTS = [
  'Autocomplete',
  'Each',
  'HolyGrailPageLayoutContainer',
  'Outlet',
  'SimpleChart',
];

// ---------------------------------------------------------------------------
// parseRawToBlueprintInput
// (ported from src/genius/tasks/page/features/index.ts)
// ---------------------------------------------------------------------------

export const parseRawToBlueprintInput = ({
  name,
  params,
  jsx,
  jss,
  metadata,
  triggers,
  dependencies,
}) => {
  const input = {
    allowedTypes: [
      'BODY_COMPONENT',
      'CONTAINER_COMPONENT',
      'CONTENT_COMPONENT',
    ],
    interactions: [],
    jsx,
    name,
    orientation: 'HORIZONTAL',
    styles: jss?.trim()?.startsWith('{') ? `() => () => (${jss})` : jss,
    triggers: JSON.stringify(triggers ?? []),
    type: 'COMPONENT',
    ...(dependencies?.length ? { dependencies } : {}),
    ...(() => {
      const parsed = metadata ? JSON.parse(metadata) : {};
      delete parsed['ai-instruction'];
      delete parsed['validation-rules'];
      const { type, allowedTypes, orientation, ...designtime } = parsed;
      return {
        ...(type === undefined ? {} : { type }),
        ...(allowedTypes === undefined ? {} : { allowedTypes }),
        ...(orientation === undefined ? {} : { orientation }),
        ...(Object.keys(designtime).length === 0
          ? {}
          : { metadata: designtime }),
      };
    })(),
  };

  const options = params
    .map((param) => {
      const {
        label,
        name,
        type: paramType,
        labels,
        values,
        default: defaultValue,
        value: fixedValue,
      } = param;

      if (['className'].includes(name)) return;
      if (['JSON', 'ReactNode', 'ReactNode[]'].includes(paramType)) return;

      let value = fixedValue ?? defaultValue;
      if (value === '[]') value = [];
      if (value === '{}') value = {};

      let { configuration } = param;
      let type;

      switch (paramType) {
        case 'boolean':
          type = 'TOGGLE';
          break;
        case 'string':
          type = 'TEXT';
          break;
        default:
          type = paramType.replaceAll(/[A-Z]/g, (c) => `_${c}`).toUpperCase();
          break;
      }

      if (type === 'TOGGLE') {
        value = !['0', 'false'].includes(value) && Boolean(value);
      }

      if (values) {
        type = 'CUSTOM';
        configuration = {
          allowedInput: values.map((value, index) => ({
            name: labels?.[index] ?? humanize(value),
            value,
          })),
          as: values.length <= 3 ? 'BUTTONGROUP' : 'DROPDOWN',
          dataType: paramType,
          ...configuration,
        };
        value = value ?? values[0];
      }

      value = value ?? '';

      return {
        key: name,
        label: label ?? humanize(name),
        type,
        value: type === 'VARIABLE' ? [value].flat() : value,
        ...(configuration ? { configuration } : {}),
      };
    })
    .filter(Boolean);

  return { input, options };
};

// ---------------------------------------------------------------------------
// convertToPrefabs
// (ported from src/genius/tasks/page/features/core/utils.ts)
// ---------------------------------------------------------------------------

const resolveOptions = ({ data, escapeValues, options, props }) => {
  const idMap = new Map();
  data?.options?.forEach((option) => {
    idMap.set(option.key ?? '', option.id);
  });

  return options.map((option, index) => {
    const id = idMap.get(option.key ?? '') ?? uuid();
    let value = props[option.key] ?? option.value;

    if (typeof value === 'string') {
      value = stripEmojis(value);
    }

    if (option.type === 'VARIABLE') {
      value = [value]
        .flat()
        .map((val) => (typeof val === 'object' ? val : `${val}`));
    }

    const configuration = deepClone(option.configuration ?? {});

    if (escapeValues) {
      value = stringify(value);
      if (configuration.allowedInput?.length) {
        configuration.allowedInput.forEach((input) => {
          if (input) input.value = stringify(input.value);
        });
      }
      if (configuration.condition) {
        configuration.condition.value = stringify(
          configuration.condition.value,
        );
      }
    }

    return { id, ...option, value, configuration, index };
  });
};

export const convertToPrefabs = ({
  jsx,
  styleId,
  blueprintsLibrary,
  escapeValues,
}) => {
  const componentBlueprints = {};

  const component = visitJSX(
    jsx,
    ({ component, props: { data, ...props }, children }) => {
      let id = data?.id ?? uuid();
      let dataLabel = props['data-label'];
      const styling = props.style ?? {};
      const blueprint = blueprintsLibrary[component];

      const adjustedStyling = Object.keys(styling).reduce((acc, key) => {
        acc[toCssProperty(key)] = styling[key];
        return acc;
      }, {});

      if (!blueprint) {
        throw new Error(
          `Component blueprint not found for component: ${component}`,
        );
      }

      const { input, options } = blueprint;
      const prefabName = input.name ?? component;
      componentBlueprints[component] = input;

      let style = !!styleId && {
        styleReference: {
          id: uuid(),
          styleId,
          componentType: 'TEXT',
          overwrite: { text: { styling: stringify(adjustedStyling) } },
        },
      };

      let descendants = callChildren(children);

      if (descendants.length === 1 && typeof descendants[0] === 'string') {
        descendants = [
          {
            id,
            parentId: '',
            type: 'COMPONENT',
            name: 'Text',
            label:
              (typeof dataLabel === 'string' ? dataLabel : data?.label) ??
              'Text',
            prefabName: 'Text',
            ...style,
            index: 0,
            options: resolveOptions({
              data,
              options: blueprintsLibrary['Text'].options,
              props: {
                content: descendants[0],
                style: styling,
                textStyle: props['textStyle'] ?? 'Body1',
              },
              escapeValues,
            }),
            optionCategories: [],
            descendants: [],
            onUpdate: [],
            afterDelete: [],
          },
        ];

        style = styleId
          ? {
              styleReference: {
                id: uuid(),
                styleId,
                componentType: 'TEXT',
                overwrite: { text: { styling: stringify({}) } },
              },
            }
          : false;

        id = uuid();
        data = undefined;
        dataLabel = undefined;
      }

      return {
        id,
        parentId: '',
        type:
          data?.options?.length && !options.length ? input.type : 'COMPONENT',
        name: prefabName,
        label:
          (typeof dataLabel === 'string' ? dataLabel : data?.label) ??
          prefabName,
        prefabName,
        ...style,
        index: 0,
        options:
          data?.options?.length && !options.length
            ? data.options
            : resolveOptions({ data, options, props, escapeValues }),
        optionCategories: [],
        descendants: addIndex(descendants, { parentId: id }),
        onUpdate: [],
        afterDelete: [],
      };
    },
  );

  return { component, componentBlueprints: Object.values(componentBlueprints) };
};

// ---------------------------------------------------------------------------
// parseRawToIDE
// (ported from src/genius/tasks/page/features/index.ts)
// ---------------------------------------------------------------------------

export const parseRawToIDE = (rawComponent, styleId, blueprintsLibrary) => {
  const { name, category, description, example, icon } = rawComponent;
  const SKIPPED_ELEMENT = 'SKIPPED';

  let properties = {};

  visitJSX(example, ({ component, props }) => {
    if (component === name) {
      properties = Object.fromEntries(
        Object.entries(props).filter(([, value]) => value !== SKIPPED_ELEMENT),
      );
    }
    return SKIPPED_ELEMENT;
  });

  const jsx = `<${name} ${stringifyProps(properties)}/>`;
  const {
    component: { id, parentId, styleReference, ...component },
    componentBlueprints,
  } = convertToPrefabs({
    blueprintsLibrary,
    escapeValues: false,
    jsx,
    styleId,
  });

  const structure = [{ ...component, ref: { id } }];

  return {
    prefab: {
      name,
      category,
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

// ---------------------------------------------------------------------------
// Main export
// ---------------------------------------------------------------------------

export async function getComponents(widgetsJsonPath) {
  const raw = await Bun.file(widgetsJsonPath).json();

  const filtered = raw
    .filter(
      (c) => c.type === 'component' && !HIDDEN_COMPONENTS.includes(c.name),
    )
    .map((c) => ({
      ...c,
      params: typeof c.params === 'string' ? JSON.parse(c.params) : c.params,
      dependencies:
        typeof c.dependencies === 'string'
          ? JSON.parse(c.dependencies)
          : (c.dependencies ?? []),
    }));

  const library = filtered.reduce((acc, c) => {
    acc[c.name] = parseRawToBlueprintInput(c);
    return acc;
  }, {});

  const ideComponents = filtered.map((c) => parseRawToIDE(c, '', library));

  return {
    prefabs: ideComponents.map((c) => c.prefab),
    templates: ideComponents.flatMap((c) => c.templates),
  };
}
