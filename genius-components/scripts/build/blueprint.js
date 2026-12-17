import { humanize } from './utils.js';
import { splitDependencies } from './dependencies.js';

const toOptionDefinitions = (options) =>
  options.map(({ configuration, key, label, type, value }, index) => ({
    key,
    label,
    type,
    value,
    configuration: configuration ?? {},
    index,
  }));

export const parseRawToBlueprintInput = ({
  name,
  params,
  jsx,
  jss,
  metadata,
  triggers,
  optionsCategories,
  dependencies,
}) => {
  const input = {
    allowedTypes: [
      'BODY_COMPONENT',
      'CONTAINER_COMPONENT',
      'CONTENT_COMPONENT',
    ],
    ...splitDependencies(dependencies),
    interactions: [],
    jsx,
    name,
    orientation: 'HORIZONTAL',
    styles: jss?.trim()?.startsWith('{') ? `() => () => (${jss})` : jss,
    triggers: JSON.stringify(triggers ?? []),
    type: 'COMPONENT',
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
      const preserveBlueprintValue = value === '[]' || value === '{}';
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
          dataType: param.type,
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
        ...(preserveBlueprintValue ? { preserveBlueprintValue } : {}),
      };
    })
    .filter((option) => !!option);

  return {
    input: { ...input, optionDefinitions: toOptionDefinitions(options) },
    optionCategories: optionsCategories ?? [],
    options,
  };
};
