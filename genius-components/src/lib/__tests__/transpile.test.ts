import { describe, expect, test } from 'bun:test';

import { transpileJsx } from '../transpile';

describe('transpileJsx', () => {
  test('turns JSX into React.createElement calls without a trailing semicolon', () => {
    const result = transpileJsx(
      '<div className={classes.root}>{children}</div>',
    );

    expect(result).toContain('React.createElement("div"');
    expect(result).toContain('className: classes.root');
    expect(result).not.toMatch(/;\s*$/);
  });

  test('routes Text and Image through the platform primitives', () => {
    const result = transpileJsx(
      '<div><Text content="a" /><Image src="b"></Image><Text>c</Text></div>',
    );

    expect(result).toContain('React.createElement($Text, {');
    expect(result).toContain('React.createElement($Image, {');
    expect(result).not.toContain('createElement(Text');
    expect(result).not.toContain('createElement(Image');
  });

  test('leaves components whose name merely starts with Text alone', () => {
    const result = transpileJsx('<TextField label="a" />');

    expect(result).toContain('React.createElement(TextField, {');
  });

  test('rewrites options.children to children', () => {
    const result = transpileJsx('<div>{options.children}</div>');

    expect(result).toContain('null, children)');
    expect(result).not.toContain('options.children');
  });

  test('strips the inlined _extends helper but keeps its call', () => {
    const result = transpileJsx('<div {...rest} className="a" />');

    expect(result).not.toContain('function _extends()');
    expect(result.startsWith('/*#__PURE__*/React.createElement')).toBe(true);
    expect(result).toContain('_extends({}, rest');
  });

  test('keeps the wrapping IIFE intact', () => {
    const result = transpileJsx(
      '(() => {\n  const { env } = B;\n  return <td className={env}>{children}</td>;\n})()',
    );

    expect(result.startsWith('(() => {')).toBe(true);
    expect(result.endsWith('})()')).toBe(true);
  });

  test('throws on invalid JSX', () => {
    expect(() => transpileJsx('<div>')).toThrow();
  });
});
