import { defineConfig } from 'oxlint';
import base from './oxlint.config.ts';

export default defineConfig({
  ignorePatterns: base.ignorePatterns,
  plugins: ['typescript'],
  categories: { correctness: 'off' },
  rules: {
    'typescript/no-floating-promises': 'error',
    'typescript/no-misused-promises': [
      'error',
      { checksVoidReturn: { attributes: false } },
    ],
    'typescript/await-thenable': 'error',
  },
});
