import {
  jsonValidator,
  jsxValidator,
  registerValidator,
  type Validator,
} from '@/lib/validation';
import type { Widget, WidgetParam } from '@/shared';
import { analyzeOptionUsage, type OptionUsage } from './optionUsageAnalysis';

const allowEmpty =
  (validator: Validator): Validator =>
  (value, ctx) => {
    if (typeof value !== 'string' || value.trim() === '') {
      return { valid: true, errors: [] };
    }
    return validator(value, ctx);
  };

registerValidator('metadata', jsonValidator);
registerValidator('pagevariables', jsonValidator);
registerValidator('example', allowEmpty(jsxValidator));
registerValidator('prefab', allowEmpty(jsxValidator));

const parseParams = (params: string): WidgetParam[] => {
  try {
    const parsed: WidgetParam[] = JSON.parse(params);
    return parsed;
  } catch {
    return [];
  }
};

const extractParamNames = (params: string): string[] =>
  parseParams(params).map(({ name }) => name);

type OptionUsageSource = Pick<
  Widget,
  'example' | 'jss' | 'jsx' | 'params' | 'prefab'
>;

const validateUsedOptions = (
  key: 'jss' | 'jsx',
  usage: OptionUsage | null,
  draft: OptionUsageSource,
): string[] => {
  if (!usage) return [];

  const paramNames = extractParamNames(draft.params);

  return [...usage.literalOptionNames]
    .filter((name) => !paramNames.includes(name))
    .map((name) => `Non-listed option in ${key.toUpperCase()}: "${name}"`);
};

const IMPLICITLY_USED_PARAMS = [
  'backgroundType',
  'displayLogic',
  'linkType',
  'sourceType',
];

const BINDING_PARAM_TYPES = new Set([
  'model',
  'pageVariable',
  'property',
  'schemaProperty',
]);

const BINDING_CONFIG_FLAGS = [
  'generatesSchemaProperty',
  'hasFileUpload',
  'isComponentState',
];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const hasBindingConfigFlag = (configuration: unknown): boolean =>
  isRecord(configuration) &&
  BINDING_CONFIG_FLAGS.some((flag) => Boolean(configuration[flag]));

const CONFIG_REFERENCE_KEYS = ['allowedKindsDependsOn', 'dependsOn'] as const;

const getConfigurationReferences = (configuration: unknown): string[] => {
  if (!isRecord(configuration)) return [];

  const conditionOption = isRecord(configuration.condition)
    ? configuration.condition.option
    : undefined;

  return [
    ...(typeof conditionOption === 'string' ? [conditionOption] : []),
    ...CONFIG_REFERENCE_KEYS.map((key) => configuration[key]).filter(
      (value): value is string => typeof value === 'string',
    ),
  ];
};

const collectReferencedParamNames = (params: WidgetParam[]): Set<string> =>
  new Set(
    params.flatMap(({ configuration }) =>
      getConfigurationReferences(configuration),
    ),
  );

const isPlatformBindingParam = (
  { configuration, name, type }: WidgetParam,
  referencedParamNames: Set<string>,
): boolean =>
  BINDING_PARAM_TYPES.has(type) ||
  hasBindingConfigFlag(configuration) ||
  referencedParamNames.has(name);

const escapeForWordBoundaryRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const isUsedInStructuralFields = (
  name: string,
  draft: OptionUsageSource,
): boolean => {
  const pattern = new RegExp(`\\b${escapeForWordBoundaryRegExp(name)}\\b`);
  return (
    (!!draft.prefab && pattern.test(draft.prefab)) ||
    (!!draft.example && pattern.test(draft.example))
  );
};

const validateDeclaredParamsAreUsed = (
  jsxUsage: OptionUsage | null,
  jssUsage: OptionUsage | null,
  draft: OptionUsageSource,
): string[] => {
  if (!jsxUsage) return [];
  if (jsxUsage.hasDynamicAccess || jssUsage?.hasDynamicAccess) return [];

  const params = parseParams(draft.params);
  const referencedParamNames = collectReferencedParamNames(params);

  const usedNames = new Set([
    ...jsxUsage.aliasOptionNames,
    ...(jssUsage?.aliasOptionNames ?? []),
  ]);
  const usesChildren =
    jsxUsage.usesChildren || (jssUsage?.usesChildren ?? false);

  return params
    .filter(({ name }) => !IMPLICITLY_USED_PARAMS.includes(name))
    .filter((param) => !isPlatformBindingParam(param, referencedParamNames))
    .filter(({ name }) => {
      const isUsedAsOption = usedNames.has(name);
      const isUsedAsChildren = name === 'children' && usesChildren;
      const isUsedStructurally = isUsedInStructuralFields(name, draft);
      return !isUsedAsOption && !isUsedAsChildren && !isUsedStructurally;
    })
    .map(({ name }) => `Non-used option: "${name}"`);
};

export const getOptionUsageNotes = (draft: OptionUsageSource): string[] => {
  const jsxUsage = analyzeOptionUsage(draft.jsx);
  const jssUsage = analyzeOptionUsage(draft.jss);

  return [
    ...new Set([
      ...validateUsedOptions('jsx', jsxUsage, draft),
      ...validateUsedOptions('jss', jssUsage, draft),
      ...validateDeclaredParamsAreUsed(jsxUsage, jssUsage, draft),
    ]),
  ];
};
