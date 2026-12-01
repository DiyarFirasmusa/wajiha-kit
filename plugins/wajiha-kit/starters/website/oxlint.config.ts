import { defineConfig } from 'oxlint';

const I18NEXT_DEFAULT = {
  name: 'i18next',
  importNames: ['default'],
  message:
    'Never use a shared i18next instance: it is a race between visitors. Use the per-request instance (useTranslation) or getFixedT from @/shared/lib/i18n/create-i18n.',
};

const ZOD_DIRECT = {
  name: 'zod',
  message:
    "Import z from '@/shared/lib/zod': it turns zod's eval fast path off, which the strict CSP would report as a violation.",
};

export default defineConfig({
  ignorePatterns: [
    '**/routeTree.gen.ts',
    '.output/**',
    '.nitro/**',
    '.tanstack/**',
    'coverage/**',
    'playwright-report/**',
    'test-results/**',
  ],

  plugins: ['react', 'typescript', 'oxc', 'jsx-a11y', 'import', 'unicorn', 'vitest'],

  categories: {
    correctness: 'error',
    suspicious: 'warn',
    perf: 'warn',
  },

  rules: {
    curly: 'error',
    // Test hooks (window.__cls) and TanStack's _notFound marker use leading underscores on purpose.
    'eslint/no-underscore-dangle': 'off',
    // The automatic JSX runtime needs no React import.
    'react/react-in-jsx-scope': 'off',
    'react/rules-of-hooks': 'error',
    'react/exhaustive-deps': 'error',
    'typescript/consistent-type-imports': 'error',
    'typescript/no-explicit-any': 'error',
    'typescript/ban-ts-comment': 'error',
    'typescript/no-non-null-assertion': 'error',
    'import/no-cycle': 'error',
    // Raw HTML is refused everywhere: neither starter renders HTML from outside today. The first page that must (an
    // article body from a CMS) adds one sanitising component and one override for its file; see the dashboard's SafeHtml.
    'react/no-danger': 'error',
    'vitest/require-mock-type-parameters': 'off',
    'vitest/no-conditional-in-test': 'off',
    // Tests must prove something: an assertion in every test, nothing focused or skipped, no weak matchers.
    'vitest/expect-expect': 'error',
    'vitest/no-focused-tests': 'error',
    'vitest/no-disabled-tests': 'error',
    'vitest/no-commented-out-tests': 'error',
    'vitest/valid-expect': ['error', { maxArgs: 2 }],
    'vitest/no-conditional-expect': 'error',
    'vitest/no-standalone-expect': 'error',
    'vitest/no-restricted-matchers': [
      'error',
      {
        toBeTruthy:
          'Assert the exact value (toBe, toEqual, toBeInTheDocument), not just that it is truthy.',
        toBeFalsy: 'Assert the exact value, not just that it is falsy.',
        'not.toBeUndefined': 'Assert the value itself, not just that it exists.',
        toBeDefined: 'Assert the value itself, not just that it is not undefined.',
      },
    ],
    'eslint/no-console': ['error', { allow: ['warn', 'error'] }],
    'eslint/max-lines': ['error', { max: 400 }],
    'no-restricted-imports': ['error', { paths: [I18NEXT_DEFAULT, ZOD_DIRECT] }],
    // A scrolling code block or table needs tabIndex={0} so a keyboard can scroll it (axe:
    // scrollable-region-focusable). Allowed on <pre> and on a named <section> (a region), nowhere else.
    'jsx-a11y/no-noninteractive-tabindex': [
      'error',
      { tags: ['pre', 'section'], roles: ['region'] },
    ],
  },

  overrides: [
    // The one wrapper, and the env schema (it runs in Node at build time and server start, never in the
    // browser, with relative imports only, so it cannot use the "@/" wrapper).
    {
      files: ['src/shared/lib/zod.ts', 'src/shared/env/schema.ts'],
      rules: { 'no-restricted-imports': ['error', { paths: [I18NEXT_DEFAULT] }] },
    },
    {
      files: [
        'scripts/**',
        'e2e/**',
        '*.config.ts',
        'src/test/**',
        '**/*.test.ts',
        '**/*.test.tsx',
      ],
      rules: {
        'import/no-unassigned-import': 'off',
        'unicorn/consistent-function-scoping': 'off',
        'eslint/no-await-in-loop': 'off',
        'eslint/no-console': 'off',
        'typescript/no-non-null-assertion': 'off',
      },
    },
  ],
});
