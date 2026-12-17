import { parse, parseExpression } from '@babel/parser';
import type {
  CallExpression,
  ConditionalExpression,
  Expression,
  Identifier,
  LogicalExpression,
  MemberExpression,
  Node,
  ObjectPattern,
  ObjectProperty,
  RestElement,
  StringLiteral,
  VariableDeclarator,
} from '@babel/types';

const OPTIONS_SOURCE_NAME = 'options';
const RESOLVE_PROPS_NAME = 'resolveProps';
const CHILDREN_NAME = 'children';

export interface OptionUsage {
  aliasOptionNames: Set<string>;
  hasDynamicAccess: boolean;
  literalOptionNames: Set<string>;
  usesChildren: boolean;
}

const isNode = (value: unknown): value is Node =>
  typeof value === 'object' && value !== null && 'type' in value;

const isIdentifier = (node: Node): node is Identifier =>
  node.type === 'Identifier';

const isCallExpression = (node: Node): node is CallExpression =>
  node.type === 'CallExpression';

const isConditionalExpression = (node: Node): node is ConditionalExpression =>
  node.type === 'ConditionalExpression';

const isLogicalExpression = (node: Node): node is LogicalExpression =>
  node.type === 'LogicalExpression';

const isMemberExpression = (node: Node): node is MemberExpression =>
  node.type === 'MemberExpression';

const isVariableDeclarator = (node: Node): node is VariableDeclarator =>
  node.type === 'VariableDeclarator';

const isObjectPattern = (node: Node): node is ObjectPattern =>
  node.type === 'ObjectPattern';

const isObjectProperty = (node: Node): node is ObjectProperty =>
  node.type === 'ObjectProperty';

const isRestElement = (node: Node): node is RestElement =>
  node.type === 'RestElement';

const isStringLiteral = (node: Node): node is StringLiteral =>
  node.type === 'StringLiteral';

const walk = (node: unknown, visit: (node: Node) => void): void => {
  if (Array.isArray(node)) {
    node.forEach((child) => walk(child, visit));
    return;
  }

  if (!isNode(node)) return;

  visit(node);
  Object.values(node).forEach((child) => walk(child, visit));
};

const expressionReferencesOptionsSource = (
  node: Expression | null | undefined,
  aliasNames: ReadonlySet<string>,
): boolean => {
  if (!node) return false;

  if (isIdentifier(node)) {
    return node.name === OPTIONS_SOURCE_NAME || aliasNames.has(node.name);
  }

  if (isCallExpression(node)) {
    return isIdentifier(node.callee) && node.callee.name === RESOLVE_PROPS_NAME;
  }

  if (isConditionalExpression(node)) {
    return (
      expressionReferencesOptionsSource(node.consequent, aliasNames) ||
      expressionReferencesOptionsSource(node.alternate, aliasNames)
    );
  }

  if (isLogicalExpression(node)) {
    return (
      expressionReferencesOptionsSource(node.left, aliasNames) ||
      expressionReferencesOptionsSource(node.right, aliasNames)
    );
  }

  return false;
};

const isSimpleDeclarator = (
  declarator: VariableDeclarator,
): declarator is VariableDeclarator & { id: Identifier } =>
  isIdentifier(declarator.id);

const resolveOptionSourceAliases = (
  declarators: VariableDeclarator[],
): Set<string> => {
  const aliasNames = new Set<string>([OPTIONS_SOURCE_NAME]);
  const simpleDeclarators = declarators.filter(isSimpleDeclarator);

  let hasChanged = true;
  while (hasChanged) {
    hasChanged = false;

    simpleDeclarators.forEach((declarator) => {
      if (aliasNames.has(declarator.id.name)) return;
      if (!expressionReferencesOptionsSource(declarator.init, aliasNames)) {
        return;
      }

      aliasNames.add(declarator.id.name);
      hasChanged = true;
    });
  }

  return aliasNames;
};

const isAliasReference = (
  node: Expression,
  aliasNames: ReadonlySet<string>,
): boolean => isIdentifier(node) && aliasNames.has(node.name);

const isLiteralOptionsIdentifier = (node: Expression): boolean =>
  isIdentifier(node) && node.name === OPTIONS_SOURCE_NAME;

const collectOptionUsage = (
  root: Node,
  aliasNames: ReadonlySet<string>,
): OptionUsage => {
  const literalOptionNames = new Set<string>();
  const aliasOptionNames = new Set<string>();
  const ignoredChildrenNodes = new Set<Node>();
  let hasDynamicAccess = false;
  let usesChildren = false;

  const recordName = (name: string, isLiteral: boolean): void => {
    aliasOptionNames.add(name);
    if (isLiteral) literalOptionNames.add(name);
    if (name === CHILDREN_NAME) usesChildren = true;
  };

  walk(root, (node) => {
    if (isMemberExpression(node)) {
      if (!node.computed && isIdentifier(node.property)) {
        ignoredChildrenNodes.add(node.property);
      }

      if (!isAliasReference(node.object, aliasNames)) return;

      const isLiteral = isLiteralOptionsIdentifier(node.object);

      if (!node.computed && isIdentifier(node.property)) {
        recordName(node.property.name, isLiteral);
        return;
      }

      if (node.computed) {
        if (isStringLiteral(node.property)) {
          recordName(node.property.value, isLiteral);
        } else {
          hasDynamicAccess = true;
        }
      }

      return;
    }

    if (isObjectProperty(node) && !node.computed && isIdentifier(node.key)) {
      ignoredChildrenNodes.add(node.key);
    }

    if (
      isVariableDeclarator(node) &&
      isObjectPattern(node.id) &&
      node.init &&
      isAliasReference(node.init, aliasNames)
    ) {
      const isLiteral = isLiteralOptionsIdentifier(node.init);

      node.id.properties.forEach((property) => {
        if (isRestElement(property)) {
          hasDynamicAccess = true;
          return;
        }
        if (!isObjectProperty(property) || property.computed) return;

        if (isIdentifier(property.key)) {
          recordName(property.key.name, isLiteral);
        } else if (isStringLiteral(property.key)) {
          recordName(property.key.value, isLiteral);
        }
      });

      return;
    }

    if (
      isIdentifier(node) &&
      node.name === CHILDREN_NAME &&
      !ignoredChildrenNodes.has(node)
    ) {
      usesChildren = true;
    }
  });

  return {
    aliasOptionNames,
    hasDynamicAccess,
    literalOptionNames,
    usesChildren,
  };
};

const parseSource = (code: string): Node | null => {
  try {
    return parse(code, { sourceType: 'module', plugins: ['jsx'] });
    // eslint-disable-next-line no-empty
  } catch {}

  try {
    return parseExpression(code, { plugins: ['jsx'] });
    // eslint-disable-next-line no-empty
  } catch {}

  try {
    return parseExpression(`(${code})`, { plugins: ['jsx'] });
  } catch {
    return null;
  }
};

export const analyzeOptionUsage = (code: string): OptionUsage | null => {
  const ast = parseSource(code);
  if (!ast) return null;

  const declarators: VariableDeclarator[] = [];
  walk(ast, (node) => {
    if (isVariableDeclarator(node)) declarators.push(node);
  });

  const aliasNames = resolveOptionSourceAliases(declarators);
  return collectOptionUsage(ast, aliasNames);
};
