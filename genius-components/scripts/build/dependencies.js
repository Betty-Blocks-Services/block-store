const isV1DependencyShape = (dep) =>
  typeof dep === 'object' &&
  dep !== null &&
  'label' in dep &&
  typeof dep.label === 'string';

export const splitDependencies = (dependencies) => {
  if (!dependencies?.length) {
    return {};
  }

  const v2 = dependencies.filter((dep) => !isV1DependencyShape(dep));

  if (v2.length === 0) {
    return { dependencies };
  }

  const v1 = dependencies.filter(isV1DependencyShape);

  return {
    ...(v1.length ? { dependencies: v1 } : {}),
    dependenciesV2: v2,
  };
};
