import { transformSync } from '@babel/core';

const prefixJsx = (jsx: string): string =>
  jsx
    .replace(/\{options\.children\}/g, '{children}')
    .replace(/<Text(\s|>)/g, '<$Text$1')
    .replace(/<\/Text>/g, '</$Text>')
    .replace(/<Image(\s|>)/g, '<$Image$1')
    .replace(/<\/Image>/g, '</$Image>');

const stripExtendsHelper = (code: string): string => {
  const start = code.indexOf('function _extends()');

  if (start === -1) {
    return code;
  }

  const bodyStart = code.indexOf('{', start);
  const characters = code.slice(bodyStart).split('');
  let depth = 0;

  const bodyLength = characters.findIndex((character) => {
    if (character === '{') {
      depth += 1;
    }
    if (character === '}') {
      depth -= 1;
    }
    return depth === 0;
  });

  if (bodyLength === -1) {
    return code;
  }

  return code.slice(bodyStart + bodyLength + 1).replace(/^\s*/, '');
};

export const transpileJsx = (jsx: string): string => {
  const result = transformSync(prefixJsx(jsx), {
    babelrc: false,
    configFile: false,
    presets: [['@babel/preset-react']],
  });

  return stripExtendsHelper(result?.code ?? '').replace(/;\s*$/, '');
};
