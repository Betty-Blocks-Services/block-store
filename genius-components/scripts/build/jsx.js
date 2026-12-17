import ts from 'typescript';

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
      children: [nested, ...rest].flat().filter((child) => !!child),
      component,
      props: props ?? {},
    }),
  )();
};
