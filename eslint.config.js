import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const noDirectAxios = { name: 'axios', message: 'Use services/api/apiClient.' };

const sharedLayers = [
  'src/components/**',
  'src/hooks/**',
  'src/services/**',
  'src/stores/**',
  'src/utils/**',
  'src/types/**',
  'src/constants/**',
  'src/permissions/**',
  'src/roles/*.ts',
  'src/roles/*/*.role.ts',
  'src/client/**',
  'src/layouts/**',
];

export default defineConfig([
  globalIgnores(['dist', 'coverage', 'playwright-report', 'test-results']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.strict,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
    rules: {
      'no-console': ['error', { allow: ['error', 'warn'] }],
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', ignoreRestSiblings: true },
      ],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    // The dev mock API is an Axios adapter, so it legitimately works with Axios types.
    ignores: ['src/services/api/**', 'src/mocks/**'],
    rules: { 'no-restricted-imports': ['error', { paths: [noDirectAxios] }] },
  },
  {
    files: sharedLayers,
    ignores: ['src/services/api/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [noDirectAxios],
          patterns: [
            {
              group: ['@/modules/*', '@/app/*', '@/mocks/*'],
              message: 'Shared code must not depend on modules, the app shell or mocks.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/modules/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [noDirectAxios],
          patterns: [
            {
              group: ['@/modules/*/*'],
              message: 'Import other modules only through their public index.ts.',
            },
            {
              group: ['@/app/*', '@/layouts/*', '@/mocks/*', '@client-override'],
              message: 'Modules must not depend on the app shell, mocks or client overrides.',
            },
          ],
        },
      ],
    },
  },
  {
    // Role screen folders point at the module page that implements each screen.
    files: ['src/roles/*/*/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [noDirectAxios],
          patterns: [
            {
              group: ['@/app/*', '@/mocks/*', '@client-override'],
              message: 'Role screens must not depend on the app shell, mocks or client overrides.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/components/ui/**'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
  {
    files: ['src/roles/member/**/*.{ts,tsx}'],
    rules: {
      'react-refresh/only-export-components': [
        'error',
        { allowConstantExport: true, allowCompoundComponents: true, extraHOCs: ['memberOnly'] },
      ],
    },
  },
  {
    files: ['*.config.ts', 'e2e/**', 'scripts/**'],
    languageOptions: { globals: globals.node },
  },
  prettier,
]);
