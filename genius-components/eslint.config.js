import js from '@eslint/js';
import globals from 'globals';
import prettierPlugin from 'eslint-plugin-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';

const FEATURES = [
  'editor',
  'interactions',
  'library',
  'palette',
  'playground',
  'previewPane',
  'shell',
  'wcag',
];

const uiBarrelPattern = {
  group: ['@/ui/*', '@/ui/**'],
  message:
    'Import ui components through the barrel (@/ui), not a deep path. Deep imports into ui/ are only allowed from within ui/ itself.',
};

const featureBoundaryConfigs = FEATURES.map((owner) => ({
  files: [`src/features/${owner}/**/*.{ts,tsx}`],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          ...FEATURES.filter((feature) => feature !== owner).map((feature) => ({
            group: [`@/features/${feature}/**`],
            message: `Import '${feature}' through its barrel (@/features/${feature}), not a deep path. Deep imports into a feature are only allowed from within that feature itself.`,
          })),
          {
            group: ['@/pages/*', '@/pages/**'],
            message:
              'features/ sit below pages/ in the layering — they must not import from pages/.',
          },
          uiBarrelPattern,
        ],
      },
    ],
  },
}));

const nonFeatureBoundaryConfig = {
  files: ['src/app/**/*.{ts,tsx}'],
  ignores: ['src/app/router.tsx'],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          ...FEATURES.map((feature) => ({
            group: [`@/features/${feature}/**`],
            message: `Import '${feature}' through its barrel (@/features/${feature}), not a deep path.`,
          })),
          {
            group: ['@/pages/*', '@/pages/**'],
            message:
              'app/ must not deep-import pages/ — only router.tsx wires up page routes.',
          },
          uiBarrelPattern,
        ],
      },
    ],
  },
};

const routerBoundaryConfig = {
  files: ['src/app/router.tsx'],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [uiBarrelPattern],
      },
    ],
  },
};

const storesBoundaryConfig = {
  files: ['src/stores/**/*.{ts,tsx}'],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [uiBarrelPattern],
      },
    ],
  },
};

const pagesBoundaryConfig = {
  files: ['src/pages/**/*.{ts,tsx}'],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          ...FEATURES.map((feature) => ({
            group: [`@/features/${feature}/**`],
            message: `Import '${feature}' through its barrel (@/features/${feature}), not a deep path.`,
          })),
          {
            group: ['@/pages/*', '@/pages/**'],
            message:
              'Pages must not import from other pages. Move genuinely shared logic to src/lib/.',
          },
          uiBarrelPattern,
        ],
      },
    ],
  },
};

export default [
  { ignores: ['dist', 'public'] },
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...js.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      'arrow-body-style': ['error', 'as-needed'],
      'func-style': ['error', 'expression'],
      'max-params': 'off',
      'no-empty-function': 'off',
      'no-duplicate-imports': 'error',
      'no-throw-literal': 'off',
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]' }],
      'no-useless-return': 'error',
      'object-shorthand': 'error',
      'prefer-arrow-callback': 'error',
      'prefer-destructuring': 'off',
      'prefer-promise-reject-errors': 'off',
      'react-hooks/error-boundaries': 'off',
      'react-hooks/globals': 'off',
      'react-hooks/preserve-manual-memoization': 'off',
      'react-hooks/refs': 'off',
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/static-components': 'off',
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],
    },
  },
  ...tseslint.config({
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: {
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'arrow-body-style': ['error', 'as-needed'],
      'func-style': ['error', 'expression'],
      'max-params': 'off',
      'no-empty-function': 'off',
      'no-duplicate-imports': 'error',
      'no-throw-literal': 'off',
      'no-unused-vars': 'off',
      'no-useless-return': 'error',
      'object-shorthand': 'error',
      'prefer-arrow-callback': 'error',
      'prefer-destructuring': 'off',
      'prefer-promise-reject-errors': 'off',
      'react-hooks/error-boundaries': 'off',
      'react-hooks/globals': 'off',
      'react-hooks/preserve-manual-memoization': 'off',
      'react-hooks/refs': 'off',
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/static-components': 'off',
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { varsIgnorePattern: '^[A-Z_]' },
      ],
    },
  }),
  {
    files: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'ImportExpression',
          message:
            "Static imports only in tests; fix the module's import-time side effects instead of deferring the import.",
        },
      ],
    },
  },
  ...featureBoundaryConfigs,
  nonFeatureBoundaryConfig,
  routerBoundaryConfig,
  storesBoundaryConfig,
  pagesBoundaryConfig,
  {
    files: ['src/ui/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/features/*', '@/features/**'],
              message:
                'ui/, shared/, and lib/ sit below features/ in the layering — they must not import from any feature.',
            },
            {
              group: ['@/app/*', '@/app/**'],
              message:
                'ui/, shared/, and lib/ sit below app/ in the layering — they must not import from app/.',
            },
            {
              group: ['@/pages/*', '@/pages/**'],
              message:
                'ui/, shared/, and lib/ sit below pages/ in the layering — they must not import from any page.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/shared/**/*.{ts,tsx}', 'src/lib/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/features/*', '@/features/**'],
              message:
                'ui/, shared/, and lib/ sit below features/ in the layering — they must not import from any feature.',
            },
            {
              group: ['@/app/*', '@/app/**'],
              message:
                'ui/, shared/, and lib/ sit below app/ in the layering — they must not import from app/.',
            },
            {
              group: ['@/pages/*', '@/pages/**'],
              message:
                'ui/, shared/, and lib/ sit below pages/ in the layering — they must not import from any page.',
            },
            uiBarrelPattern,
          ],
        },
      ],
    },
  },
  {
    files: ['store/components/**/*.{js,jsx}'],
    languageOptions: {
      globals: {
        B: 'readonly',
        Children: 'readonly',
        Icons: 'readonly',
        React: 'readonly',
        __SECRET_PROPS_DO_NOT_USE: 'readonly',
        children: 'writable',
        classes: 'readonly',
        dependencies: 'readonly',
        includeStyling: 'readonly',
        isValidElement: 'readonly',
        options: 'readonly',
        resolveProps: 'readonly',
        useEffect: 'readonly',
        useRef: 'readonly',
        useState: 'readonly',
      },
    },
    rules: {
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-undef': 'off',
      'no-unused-vars': [
        'error',
        { varsIgnorePattern: '^[A-Z_]', caughtErrors: 'none' },
      ],
    },
  },
  {
    files: ['src/**/*.{js,jsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Program',
          message: 'src is TypeScript-only — rename to .ts/.tsx.',
        },
      ],
    },
  },
  {
    files: ['**/*.{js,jsx,ts,tsx}'],
    plugins: { prettier: prettierPlugin },
    rules: { 'prettier/prettier': 'error' },
  },
];
