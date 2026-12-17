import { visitJSX } from './jsx.js';
import {
  addIndex,
  callChildren,
  deepClone,
  stringify,
  stripEmojis,
  toCssProperty,
} from './utils.js';

const AssignableComponentType = { Component: 'COMPONENT' };
const StyleTypes = { Text: 'TEXT' };

const isVariableReference = (value) =>
  typeof value === 'object' &&
  value !== null &&
  'type' in value &&
  typeof value.type === 'string';

export const normalizeStaticOrVariableValue = (value) => {
  const [firstValue] = [value].flat();

  if (typeof firstValue === 'string' || typeof firstValue === 'boolean') {
    return [firstValue];
  }

  if (typeof firstValue === 'number') {
    return [`${firstValue}`];
  }

  if (isVariableReference(firstValue)) {
    return [firstValue];
  }

  return [''];
};

const resolveOptions = ({ escapeValues, options, props }) =>
  options.map((option, index) => {
    let value = props[option.key] ?? option.value;

    if (typeof value === 'string') {
      value = stripEmojis(value);
    }

    if (option.type === 'VARIABLE') {
      value = [value]
        .flat()
        .filter((val) => val != null)
        .map((val) => (typeof val === 'object' ? val : `${val}`));
    }

    if (option.type === 'STATIC_OR_VARIABLE') {
      value = normalizeStaticOrVariableValue(value);
    }

    const configuration = deepClone(option.configuration ?? {});

    if (escapeValues) {
      value = stringify(value);
      if (configuration.allowedInput?.length) {
        configuration.allowedInput.forEach((input) => {
          if (input) {
            input.value = stringify(input.value);
          }
        });
      }
      if (configuration.condition) {
        configuration.condition.value = stringify(
          configuration.condition.value,
        );
      }
    }

    return {
      key: option.key,
      label: option.label,
      type: option.type,
      value,
      configuration,
      index,
    };
  });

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
      let dataLabel = props['data-label'];
      const styling = props.style ?? {};
      const blueprint = blueprintsLibrary[component];

      const adjustedStyling = Object.keys(styling).reduce((acc, key) => {
        const cssProperty = toCssProperty(key);
        acc[cssProperty] = styling[key];
        return acc;
      }, {});

      if (!blueprint) {
        throw new Error(
          `Component blueprint not found for component: ${component}`,
        );
      }

      const { input, options, optionCategories } = blueprint;
      const prefabName = input.name ?? component;
      componentBlueprints[component] = input;

      const hasAdjustedStyling = Object.keys(adjustedStyling).length > 0;
      let style = (!!styleId || hasAdjustedStyling) && {
        styleReference: {
          styleId: styleId || '',
          componentType: StyleTypes.Text,
          overwrite: {
            text: {
              styling: stringify(adjustedStyling),
            },
          },
        },
      };

      let descendants = callChildren(children);

      if (descendants.length === 1 && typeof descendants[0] === 'string') {
        descendants = [
          {
            type: AssignableComponentType.Component,
            name: 'Text',
            label:
              (typeof dataLabel === 'string' ? dataLabel : data?.label) ??
              'Text',
            prefabName: 'Text',
            ...style,
            index: 0,
            options: resolveOptions({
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

        style = {
          styleReference: {
            styleId,
            componentType: StyleTypes.Text,
            overwrite: {
              text: {
                styling: stringify({}),
              },
            },
          },
        };

        data = undefined;
        dataLabel = undefined;
      }

      return {
        type:
          data?.options?.length && !options.length
            ? input.type
            : AssignableComponentType.Component,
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
            : resolveOptions({
                options,
                props,
                escapeValues,
              }),
        optionCategories: optionCategories ?? [],
        descendants: addIndex(descendants),
        onUpdate: [],
        afterDelete: [],
      };
    },
  );
  return { component, componentBlueprints: Object.values(componentBlueprints) };
};
