import type { Widget } from '@/shared';

export const makeWidget = (overrides: Partial<Widget> = {}): Widget => ({
  category: '',
  dependencies: '[]',
  description: '',
  jss: '{}',
  jsx: '<div></div>',
  metadata: '{}',
  name: 'Test',
  optionsCategories: '[]',
  pagevariables: '{}',
  params: '[]',
  triggers: '[]',
  type: 'component',
  ...overrides,
});
