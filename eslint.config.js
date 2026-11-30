import js from '@eslint/js';
import comments from '@eslint-community/eslint-plugin-eslint-comments';
import compat from 'eslint-plugin-compat';
import es from 'eslint-plugin-es-x';
import regexp from 'eslint-plugin-regexp';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  // consumer/ type-checks the built package (npm run types:consumer); it has its own tsconfigs.
  // docs/ is its own package (Astro checks its .astro and .mdx files); its scripts are linted below.
  { ignores: ['dist', 'coverage', 'node_modules', 'consumer', 'examples', 'registry/test', 'registry/.build', 'docs/dist', 'docs/node_modules', 'docs/.astro'] },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
  {
    files: ['src/**'],
    plugins: { comments, compat, 'es-x': es, regexp },
    rules: {
      ...reactHooks.configs.flat.recommended.rules,
      'react-hooks/exhaustive-deps': 'error',
      'regexp/no-super-linear-move': ['error', { report: 'potential', ignoreSticky: false, ignorePartial: false }],
      'regexp/no-super-linear-backtracking': ['error', { report: 'potential' }],
      'compat/compat': 'error',
      'es-x/no-regexp-lookbehind-assertions': 'error',
      'es-x/no-regexp-d-flag': 'error',
      'es-x/no-regexp-v-flag': 'error',
      'es-x/no-regexp-duplicate-named-capturing-groups': 'error',
      'es-x/no-regexp-modifiers': 'error',
      'es-x/no-regexp-unicode-property-escapes-2021': 'error',
      'es-x/no-regexp-unicode-property-escapes-2022': 'error',
      'es-x/no-regexp-unicode-property-escapes-2023': 'error',
      'comments/require-description': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': ['error', { considerDefaultExhaustiveForUnions: false, requireDefaultForNonUnion: true }],
      // Each entry point bundles its own copy of CopyFailure: a failure from another entry point is
      // not an instance of this one. isCopyFailure() checks the shared brand instead.
      'no-restricted-syntax': [
        'error',
        {
          selector: "BinaryExpression[operator='instanceof'][right.name='CopyFailure']",
          message: 'Use isCopyFailure(): a CopyFailure from another entry point is not an instance of this copy of the class.',
        },
      ],
    },
  },
  {
    files: ['test/**'],
    rules: {
      '@typescript-eslint/no-unused-vars': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/require-await': 'off',
      '@typescript-eslint/no-empty-function': 'off',
      // Vitest's asymmetric matchers (expect.any, expect.objectContaining) are typed `any`.
      '@typescript-eslint/no-unsafe-assignment': 'off',
    },
  },
  { files: ['**/*.js', '**/*.mjs', '**/*.cjs', 'docs/**/*.ts'], ...tseslint.configs.disableTypeChecked },
  {
    // Build and test scripts run on Node, not in the browser.
    files: ['scripts/**/*.js', 'scripts/**/*.mjs', 'e2e/**/*.js', 'docs/*.mjs', 'docs/integrations/**', 'docs/scripts/**'],
    languageOptions: {
      globals: { console: 'readonly', fetch: 'readonly', URL: 'readonly', AbortSignal: 'readonly', Blob: 'readonly', process: 'readonly' },
    },
  },
  {
    files: ['scripts/**/*.cjs'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: { console: 'readonly', process: 'readonly', require: 'readonly' },
    },
    // These files exist to check the CommonJS build through require().
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
  {
    // The docs' live demos run in the browser, on the built package.
    files: ['docs/src/**/*.js'],
    languageOptions: {
      globals: {
        window: 'readonly', document: 'readonly', location: 'readonly', navigator: 'readonly', console: 'readonly',
        setTimeout: 'readonly', clearTimeout: 'readonly', requestAnimationFrame: 'readonly', performance: 'readonly',
        matchMedia: 'readonly', getSelection: 'readonly', fetch: 'readonly', URL: 'readonly', File: 'readonly', Blob: 'readonly',
        Image: 'readonly', DataTransfer: 'readonly', DOMParser: 'readonly', Node: 'readonly', NodeFilter: 'readonly',
        MutationObserver: 'readonly', HTMLElement: 'readonly', HTMLInputElement: 'readonly', HTMLTextAreaElement: 'readonly', Range: 'readonly',
        AbortController: 'readonly', TextEncoder: 'readonly', crypto: 'readonly', btoa: 'readonly', Event: 'readonly', KeyboardEvent: 'readonly', ClipboardEvent: 'readonly', Intl: 'readonly',
      },
    },
  },
);
