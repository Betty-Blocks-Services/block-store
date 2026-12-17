import type { Widget } from '@/shared';
import type { EditorTab } from './types';

export const TAB_FIELDS: Record<EditorTab, (keyof Widget)[]> = {
  code: ['jsx', 'jss', 'dependencies'],
  data: ['triggers', 'pagevariables'],
  example: ['example'],
  metadata: [
    'displayName',
    'category',
    'description',
    'purpose',
    'instructions',
    'tags',
    'icon',
    'type',
    'metadata',
  ],
  options: ['params', 'optionsCategories'],
  prefab: ['prefab'],
};
