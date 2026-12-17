import ts from 'typescript';

const LITERAL_KINDS = new Set([
  ts.SyntaxKind.StringLiteral,
  ts.SyntaxKind.NoSubstitutionTemplateLiteral,
  ts.SyntaxKind.TemplateHead,
  ts.SyntaxKind.TemplateMiddle,
  ts.SyntaxKind.TemplateTail,
]);

const literalRanges = (code, scriptKind) => {
  const source = ts.createSourceFile(
    'component.jsx',
    code,
    ts.ScriptTarget.ESNext,
    false,
    scriptKind,
  );
  const ranges = [];
  const visit = (node) => {
    if (LITERAL_KINDS.has(node.kind)) {
      ranges.push([node.getStart(source), node.end]);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return ranges;
};

export const compactCode = (code, scriptKind = ts.ScriptKind.JSX) => {
  if (typeof code !== 'string' || code === '') return code;
  const ranges = literalRanges(code, scriptKind);
  const insideLiteral = (offset) =>
    ranges.some(([start, end]) => offset > start && offset < end);
  let offset = 0;
  return code
    .split('\n')
    .map((line) => {
      const lineStart = offset;
      offset += line.length + 1;
      return insideLiteral(lineStart) ? line : line.replace(/^[ \t]+/, '');
    })
    .join('\n');
};

export const compactComponent = (rawComponent) => {
  const compacted = {
    ...rawComponent,
    jsx: compactCode(rawComponent.jsx, ts.ScriptKind.JSX),
  };
  if (rawComponent.transpiledJsx !== undefined) {
    compacted.transpiledJsx = compactCode(
      rawComponent.transpiledJsx,
      ts.ScriptKind.JS,
    );
  }
  return compacted;
};
