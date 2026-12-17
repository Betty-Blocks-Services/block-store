import type { DependencySpec } from '@/lib/dependencies';

export const splitPackageSpec = (
  spec: string,
): { name: string; version?: string } => {
  const at = spec.lastIndexOf('@');
  if (at <= 0) return { name: spec };
  return { name: spec.slice(0, at), version: spec.slice(at + 1) };
};

export const joinPackageSpec = (name: string, version: string): string =>
  version ? `${name}@${version}` : name;

export const getDependencyDetails = (
  dependency: DependencySpec,
): Record<string, unknown> => {
  const { package: _packageSpec, ...rest } = dependency;
  return rest;
};

export const isValidDependency = (dependency: DependencySpec): boolean =>
  typeof dependency === 'object' &&
  dependency !== null &&
  typeof dependency.package === 'string';
