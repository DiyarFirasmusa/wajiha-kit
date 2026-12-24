import { readdirSync } from 'node:fs';
import { defineConfig, type OxlintOverride } from 'oxlint';

/*
 * Layer boundaries (no-restricted-imports), generated from the folders so a
 * new feature is covered without editing this file:
 *   - shared code (everything under src/shared) never imports a feature,
 *     a layout or a route;
 *   - a feature never imports another feature, a layout or a route, and never
 *     reaches out of its own folder with a relative path (use `@/` across);
 *   - `features/fallback` is the shared error-screens feature: any feature may
 *     import it.
 * Both the `@/` form and relative paths are matched, at every folder depth, by
 * regex on the import source. `scripts/probe-lint-boundaries.ts` proves it.
 */
function subfolders(path: string): string[] {
  return readdirSync(path, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
}

export const FEATURES_DIR = 'src/features';
export const SHARED_FEATURE = 'fallback';
/** Every folder under `src/shared`, so a new one is covered without editing this file. */
export const SHARED_DIRS = subfolders('src/shared');
/** Deepest folder nesting inside a feature that the relative-path rule covers. */
export const MAX_FEATURE_DEPTH = 8;

/** `<group>/<feature>`, or just `fallback` for the shared error screens. */
export const FEATURE_ROOTS = subfolders(FEATURES_DIR).flatMap((group) =>
  group === SHARED_FEATURE
    ? [group]
    : subfolders(`${FEATURES_DIR}/${group}`).map((name) => `${group}/${name}`),
);

const ALIAS_ONLY_ABOVE = '(features|layout|routes)';

const AXIOS_PATH = {
  name: 'axios',
  message:
    'Import axios only inside src/api/**; use getErrorStatus / getErrorData / isNotFoundError from @/api/error/api-error elsewhere.',
};

/** Shared code: nothing from features, layouts or routes, by alias or relative path. */
const sharedPatterns = [
  {
    regex: `^@/${ALIAS_ONLY_ABOVE}(/|$)`,
    message:
      'Shared code must not import a feature, a layout or a route. Move the shared part down into src/shared/ instead.',
  },
  {
    regex: `^(\\.{1,2}/)+${ALIAS_ONLY_ABOVE}(/|$)`,
    message:
      'Shared code must not import a feature, a layout or a route (relative paths included).',
  },
];

/** Another feature's alias path: every feature except this one and the shared one. */
function featurePatterns(root: string, depth: number) {
  const others = FEATURE_ROOTS.filter(
    (other) => other !== root && other !== SHARED_FEATURE,
  );
  return [
    ...(others.length > 0
      ? [
          {
            regex: `^@/features/(${others.join('|')})(/|$)`,
            message:
              'A feature never imports another feature. Move the shared part down into src/shared/ (a file lives in the deepest folder that contains every importer).',
          },
        ]
      : []),
    {
      regex: '^@/(layout|routes)(/|$)',
      message: 'A feature never imports a layout or a route.',
    },
    {
      // `../` x (depth + 1) leaves the feature folder.
      regex: `^(\\.\\./){${depth + 1},}`,
      message:
        'A relative import must stay inside its feature folder; use `@/` to reach shared code.',
    },
  ];
}

const nested = (depth: number) => '*/'.repeat(depth);
const TEST_EXTENSIONS = ['*.test.ts', '*.test.tsx'];

function sharedOverrides(): OxlintOverride[] {
  return SHARED_DIRS.flatMap((dir) => [
    {
      files: [`src/shared/${dir}/**`],
      rules: {
        'no-restricted-imports': [
          'error',
          { paths: [AXIOS_PATH], patterns: sharedPatterns },
        ],
      },
    },
    {
      // Tests may import axios (to build errors); the boundary still holds.
      files: TEST_EXTENSIONS.map((ext) => `src/shared/${dir}/**/${ext}`),
      rules: {
        'no-restricted-imports': ['error', { patterns: sharedPatterns }],
      },
    },
  ]);
}

/** One override per feature and folder depth: the relative rule needs the depth. */
function featureOverrides(): OxlintOverride[] {
  return FEATURE_ROOTS.flatMap((root) =>
    Array.from({ length: MAX_FEATURE_DEPTH + 1 }, (_, depth) => depth).flatMap(
      (depth) => {
        const folder = `${FEATURES_DIR}/${root}/${nested(depth)}`;
        const rule = (
          paths: (typeof AXIOS_PATH)[],
        ): OxlintOverride['rules'] => ({
          'no-restricted-imports': [
            'error',
            { paths, patterns: featurePatterns(root, depth) },
          ],
        });
        return [
          {
            files: [`${folder}*.ts`, `${folder}*.tsx`],
            rules: rule([AXIOS_PATH]),
          },
          {
            files: TEST_EXTENSIONS.map((ext) => `${folder}${ext}`),
            rules: rule([]),
          },
        ];
      },
    ),
  );
}

export default defineConfig({
  ignorePatterns: [
    'dist/**',
    'dist-e2e/**',
    'coverage/**',
    'playwright-report/**',
    'test-results/**',
    'src/routeTree.gen.ts',
    'public/mockServiceWorker.js',
  ],

  plugins: ['eslint', 'typescript', 'unicorn', 'oxc', 'react', 'vitest'],
  categories: {
    correctness: 'warn',
    suspicious: 'warn',
    pedantic: 'warn',
    perf: 'warn',
  },

  rules: {
    curly: 'error',
    'no-unused-expressions': 'off',

    'oxc/no-map-spread': 'off',

    // No escape hatches: no any, no @ts-ignore, no lint-disable comments.
    'typescript/no-explicit-any': 'error',
    'typescript/ban-ts-comment': 'error',
    'eslint/no-warning-comments': 'off',
    'oxc/no-barrel-file': 'off',

    'typescript/consistent-type-imports': 'warn',

    // CLAUDE.md "no `as` to silence the compiler": narrow with a type guard or
    // zod instead. `as const` stays allowed. Vendored code and tests are
    // switched off in the overrides below.
    'typescript/consistent-type-assertions': [
      'error',
      { assertionStyle: 'never' },
    ],

    // Pedantic rules that only add noise here.
    'eslint/require-unicode-regexp': 'off',
    'eslint/no-shadow': 'off',
    'eslint/max-lines-per-function': 'off',
    'eslint/max-classes-per-file': 'off',
    'eslint/no-await-in-loop': 'off',
    'eslint/no-negated-condition': 'off',
    'unicorn/no-negated-condition': 'off',
    // Built for window.postMessage; BroadcastChannel.postMessage (the cross-tab
    // session sync) takes no target origin, so every call would be flagged.
    'unicorn/require-post-message-target-origin': 'off',
    'eslint/require-await': 'off',

    // Plugins added for the baseline (react, vitest). Their category defaults are mostly noise here
    // (automatic JSX runtime, React Compiler heuristics, test style), so the rules that are kept are named below.
    'react/react-in-jsx-scope': 'off',
    'react/jsx-no-useless-fragment': 'off',
    'react/no-array-index-key': 'off',
    'react/jsx-no-constructed-context-values': 'off',
    'react/no-object-type-as-default-prop': 'off',
    'react/memo-dependencies': 'off',
    'react/incompatible-library': 'off',
    'react/purity': 'off',
    'react/set-state-in-effect': 'off',
    'react/immutability': 'off',
    'react/refs': 'off',
    'vitest/require-mock-type-parameters': 'off',
    'vitest/no-conditional-in-test': 'off',

    // Raw HTML goes through the one SafeHtml component (src/shared/components/shared/safe-html.tsx), nowhere else.
    'react/no-danger': 'error',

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
        'not.toBeUndefined':
          'Assert the value itself, not just that it exists.',
        toBeDefined:
          'Assert the value itself, not just that it is not undefined.',
      },
    ],

    // Files stay under 400 lines (blank lines and comments do not count).
    'eslint/max-lines': [
      'error',
      { max: 400, skipBlankLines: true, skipComments: true },
    ],

    'no-restricted-imports': [
      'error',
      {
        paths: [
          {
            name: 'axios',
            message:
              'Import axios only inside src/api/**; use getErrorStatus / getErrorData / isNotFoundError from @/api/error/api-error elsewhere.',
          },
        ],
      },
    ],
  },

  overrides: [
    {
      // The page function runs in the browser: its helpers must live inside it.
      files: ['e2e/harness/measure.ts', 'e2e/harness/mobile.ts'],
      rules: { 'unicorn/consistent-function-scoping': 'off' },
    },
    {
      // The API layer talks to stores and services only, never to hooks or UI.
      files: ['src/api/**'],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: [
              {
                regex:
                  '^@/(features|layout|routes|(shared/)?(hooks|components))(/|$)',
                message:
                  'The API layer must not import UI, hooks or features. Announce events (see api/auth/session-hooks.ts) instead.',
              },
              {
                regex:
                  '^(\\.{1,2}/)+(features|layout|routes|(shared/)?(hooks|components))(/|$)',
                message:
                  'The API layer must not import UI, hooks or features (relative paths included).',
              },
            ],
          },
        ],
      },
    },
    {
      files: [
        '**/*.test.ts',
        '**/*.test.tsx',
        'src/test/**',
        'e2e/**',
        'scripts/**',
      ],
      rules: {
        'no-restricted-imports': 'off',
        'eslint/max-lines': [
          'error',
          { max: 600, skipBlankLines: true, skipComments: true },
        ],
      },
    },
    {
      // Vendored shadcn/ui and third-party glue keep the upstream style, and a
      // test may cast a fixture or a mock response; production code may not.
      files: [
        'src/shared/components/ui/**',
        'src/shared/lib/vendor/**',
        '**/*.test.ts',
        '**/*.test.tsx',
        'src/test/**',
        'e2e/**',
        'scripts/**',
      ],
      rules: { 'typescript/consistent-type-assertions': 'off' },
    },
    {
      // Intentional: the sidebar re-computes on a permissions snapshot its callback reads from the store, and the
      // combobox effect re-runs when the list grows. Playwright fixtures call `use`, which is not a hook.
      files: [
        'src/layout/dashboard/sidebar/hooks/use-sidebar.ts',
        'src/shared/components/fields/combobox.tsx',
      ],
      rules: {
        'react/exhaustive-deps': 'off',
        'react/exhaustive-effect-dependencies': 'off',
      },
    },
    {
      files: ['e2e/**', 'src/test/**'],
      rules: {
        'react/rules-of-hooks': 'off',
        'react/no-children-prop': 'off',
      },
    },
    {
      // The chart primitive writes a <style> block from its own config, never user HTML; SafeHtml is the one
      // component that sanitises a string of HTML before it reaches the page.
      files: [
        'src/shared/components/ui/chart.tsx',
        'src/shared/components/shared/safe-html.tsx',
      ],
      rules: { 'react/no-danger': 'off' },
    },
    {
      // The mock backend's one typed boundary: a request body is read as the
      // contract type here, and every handler validates it before use.
      files: ['src/shared/mocks/core.ts'],
      rules: { 'typescript/consistent-type-assertions': 'off' },
    },
    ...sharedOverrides(),
    ...featureOverrides(),
  ],
});
