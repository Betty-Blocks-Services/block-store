import { parse } from '@babel/parser';
import generate from '@babel/generator';

export const collapseFunction = (source: string): string => {
  const ast = parse(source, { sourceType: 'script' });
  const [statement] = ast.program.body;

  if (statement.type !== 'ExpressionStatement') {
    throw new Error(
      `Expected a single expression statement, got "${statement.type}"`,
    );
  }

  const { code } = generate(statement.expression, { concise: true }, source);

  return code.replace(/^([A-Za-z_$][\w$]*)(\s*=>)/, '($1)$2');
};
