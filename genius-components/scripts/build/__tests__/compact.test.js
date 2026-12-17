import { describe, expect, test } from 'bun:test';

import ts from 'typescript';

import { compactCode, compactComponent } from '../compact.js';
import { toComponentsFile } from '../index.js';

const transpile = (code) =>
  ts.transpileModule(code, {
    compilerOptions: {
      jsx: ts.JsxEmit.React,
      module: ts.ModuleKind.None,
      target: ts.ScriptTarget.ESNext,
    },
  }).outputText;

describe('compactCode', () => {
  test('takes the indentation off every line of code', () => {
    const code = '(() => {\n    const a = 1;\n      return a;\n})()';
    expect(compactCode(code)).toBe('(() => {\nconst a = 1;\nreturn a;\n})()');
  });

  test('keeps the lines inside a template literal as they are', () => {
    const code =
      'const q = `query {\n    allItems {\n      id\n    }\n  }`;\n    run(q);';
    expect(compactCode(code)).toBe(
      'const q = `query {\n    allItems {\n      id\n    }\n  }`;\nrun(q);',
    );
  });

  test('keeps the text of a template literal with substitutions', () => {
    const code =
      'const t = `a\n    ${x}\n    b ${y}\n    c`;\n    const z = `\n  d`;';
    expect(compactCode(code)).toBe(
      'const t = `a\n    ${x}\n    b ${y}\n    c`;\nconst z = `\n  d`;',
    );
  });

  test('keeps a string continued over lines as it is', () => {
    const code = "const s = 'a\\\n      b';\n    run(s);";
    expect(transpile(compactCode(code))).toBe(transpile(code));
    expect(compactCode(code)).toBe("const s = 'a\\\n      b';\nrun(s);");
  });

  test('keeps a JSX attribute string over lines as it is', () => {
    const code = 'const el = (\n  <a\n    title="x\n     y"\n  />\n);';
    expect(transpile(compactCode(code))).toBe(transpile(code));
  });

  test('takes off spaces and tabs only, no other white space', () => {
    expect(compactCode('\t  a();\n\u2003b();')).toBe('a();\n\u2003b();');
  });

  test('leaves the meaning of JSX text the same', () => {
    const code =
      'const el = (\n  <div>\n      Some text\n      over two lines\n  </div>\n);';
    expect(transpile(compactCode(code))).toBe(transpile(code));
  });

  test('is the same when run twice', () => {
    const code = '  const a = `x\n  y`;\n    b();';
    expect(compactCode(compactCode(code))).toBe(compactCode(code));
  });

  test('passes a missing or empty value through', () => {
    expect(compactCode(undefined)).toBe(undefined);
    expect(compactCode('')).toBe('');
  });
});

describe('compactComponent', () => {
  test('compacts jsx and transpiledJsx and keeps every other field', () => {
    const raw = {
      name: 'Card',
      jsx: '(() => {\n    return <div />;\n})()',
      transpiledJsx: '(() => {\n    return null;\n})()',
      jss: '{\n  root: {}\n}',
    };
    expect(compactComponent(raw)).toEqual({
      name: 'Card',
      jsx: '(() => {\nreturn <div />;\n})()',
      transpiledJsx: '(() => {\nreturn null;\n})()',
      jss: '{\n  root: {}\n}',
    });
  });

  test('adds no transpiledJsx when the component has none', () => {
    expect('transpiledJsx' in compactComponent({ jsx: 'a' })).toBe(false);
  });
});

describe('toComponentsFile', () => {
  test('writes the compacted code into the components file', () => {
    const file = toComponentsFile([
      {
        category: 'Content',
        dependencies: [],
        example: '<Card />',
        jss: '{}',
        jsx: '(() => {\n    return <div />;\n})()',
        metadata: JSON.stringify({
          type: 'CONTENT_COMPONENT',
          allowedTypes: [],
        }),
        name: 'Card',
        optionsCategories: [],
        params: [],
        triggers: [],
        type: 'component',
      },
    ]);
    expect(file.components[0].jsx).toBe('(() => {\nreturn <div />;\n})()');
  });
});
