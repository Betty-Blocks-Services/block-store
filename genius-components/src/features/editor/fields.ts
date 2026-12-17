export interface FieldConfig {
  key: 'jsx' | 'jss';
  language: string;
  placeholder: string;
  title: string;
}

export const CODE_FIELDS: FieldConfig[] = [
  {
    key: 'jss',
    language: 'json',
    placeholder: 'Click to add JSS styles…',
    title: 'JSS',
  },
  {
    key: 'jsx',
    language: 'javascript',
    placeholder: 'Click to add JSX template…',
    title: 'JSX',
  },
];
