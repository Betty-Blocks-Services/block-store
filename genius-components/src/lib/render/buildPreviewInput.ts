import React from 'react';
import { createUseStyles } from 'react-jss';

import type { Widget } from '../../shared/widget';
import { B, theme } from './theme/constants';
import type { RenderMode } from './types';

const JSX_FIELD_REPLACEMENTS: [RegExp | string, string][] = [
  ['{options.children}', '{children}'],
  [/<Text(\s|>)/g, '<$Text$1'],
  [/<\/Text>/g, '</$Text>'],
  [/<Image(\s|>)/g, '<$Image$1'],
  [/<\/Image>/g, '</$Image>'],
  [/<Table(\s|>)/g, '<$Table$1'],
  [/<\/Table>/g, '</$Table>'],
];

export const prefixWidgetJsx = (jsx: string): string =>
  JSX_FIELD_REPLACEMENTS.reduce(
    (result, [pattern, replacement]) => result.replace(pattern, replacement),
    jsx,
  );

export const parseWidgetDefaultOptions = (
  params: string | undefined,
): Record<string, unknown> =>
  JSON.parse(params ?? '[]').reduce(
    (
      acc: Record<string, unknown>,
      { name, value }: { name: string; value: unknown },
    ) => {
      if (typeof value === 'undefined') {
        return acc;
      }
      return { ...acc, [name]: value };
    },
    {},
  );

const PRIORITY_WIDGET_CATEGORIES = ['Containers', 'Content', 'Form Control'];

export const rankWidgetCategory = (widget: Widget): number =>
  PRIORITY_WIDGET_CATEGORIES.includes(widget.category) ? 0 : 1;

const transpile = (jsx: string, filename?: string): string => {
  try {
    return window.Babel.transform(prefixWidgetJsx(jsx), {
      presets: [['react', { runtime: 'classic' }]],
      filename,
    }).code;
  } catch (error) {
    console.error('Transpile error:', error);
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to transpile JSX: ${message}`, { cause: error });
  }
};

export const createComponents = (
  widgets: Widget[],
  testOptions: Record<string, unknown> = {},
  widgetName = '',
): string => {
  try {
    const STYLING = '_styling';
    return [...widgets]
      .sort((a, b) => rankWidgetCategory(a) - rankWidgetCategory(b))
      .map(({ jsxPath, name, jsx, jss, params }) => {
        const filename =
          jsxPath || (name ? `store/components/${name}/widget.jsx` : undefined);
        const defaultOptions = parseWidgetDefaultOptions(params);
        return `
          const use${name}Styles = (() => {
            const styles = ${jss?.startsWith('(B)') ? `(${jss})(B)(theme)` : jss || '{}'};
            styles.${STYLING} = ({ options }) => {
              return options.style || {};
            };
            return createUseStyles(styles);
          })();
          const ${name} = ({ children, ...props }) => {
            const testOverrides = ${JSON.stringify(name === widgetName ? testOptions : {})};
            const options = {...${JSON.stringify(defaultOptions)}, ...props, ...testOverrides};
            const { Children, isValidElement, useEffect, useRef, useState } = React;
            const classes = use${name}Styles({ options });
            const includeStyling = (className) => [classes.${STYLING}, className].filter(Boolean).join(' ');
            children = React.Children.toArray(children);

            const [value, setValue] = useState('');
            options.value = value;
            options.onChange = setValue;

            try {
              return ${transpile(jsx || '<div>Invalid JSX</div>', filename)}
            } catch (error) {
              console.error('Widget ${name} error:', error);
              // Let the boundary show the dependency placeholder instead of
              // this per-widget box (catches synchronous throws on a missing
              // binding).
              if (placeholderOnError) throw error;
              return React.createElement('div', {
                style: {
                  padding: '1rem',
                  backgroundColor: '#f8d7da',
                  border: '1px solid #f5c6cb',
                  borderRadius: '4px',
                  color: '#721c24'
                }
              }, 'Error in ${name} widget');
            }
          };
          ${['Image', 'Table', 'Text'].includes(name) ? `const $${name} = ${name};` : ''}
        `;
      })
      .join('\n');
  } catch (error) {
    console.error('Create components error:', error);
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to create components: ${message}`, {
      cause: error,
    });
  }
};

export const createExample = (
  widgets: Widget[],
  example: string,
  mode: RenderMode | undefined,
  testOptions: Record<string, unknown> = {},
  widgetName = '',
  dependencies: Record<string, unknown> = {},
  placeholderOnError = false,
  pageVariables: Record<string, unknown> = {},
): React.ComponentType => {
  try {
    if (!widgets || !Array.isArray(widgets)) {
      throw new Error('Invalid widgets data');
    }

    if (!example || typeof example !== 'string') {
      throw new Error('Invalid example data');
    }

    return new Function(
      'React',
      'createUseStyles',
      'B',
      'theme',
      'dependencies',
      'placeholderOnError',
      'pagevariables',
      `
        try {

          ${createComponents(widgets, testOptions, widgetName)}

          const Example = () => {
            try {
              return ${transpile(`<div className="we-example">${example.replace(/;$/m, '')}</div>`)}
            } catch (error) {
              console.error('Example render error:', error);
              if (placeholderOnError) throw error;
              return React.createElement('div', {
                style: {
                  padding: '1rem',
                  backgroundColor: '#f8d7da',
                  border: '1px solid #f5c6cb',
                  borderRadius: '4px',
                  color: '#721c24'
                }
              }, 'Error rendering example');
            }
          };

          return Example;
        } catch (error) {
          console.error('Example creation error:', error);
          return () => React.createElement('div', {
            style: {
              padding: '1rem',
              backgroundColor: '#f8d7da',
              border: '1px solid #f5c6cb',
              borderRadius: '4px',
              color: '#721c24'
            }
          }, 'Failed to create example component');
        }
      `,
    )(
      React,
      createUseStyles,
      mode ? { ...B, env: mode } : B,
      theme,
      dependencies,
      placeholderOnError,
      pageVariables,
    );
  } catch (error) {
    console.error('Create example error:', error);
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to create example: ${message}`, { cause: error });
  }
};
