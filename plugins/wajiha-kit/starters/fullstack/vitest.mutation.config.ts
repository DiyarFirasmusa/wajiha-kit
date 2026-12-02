import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: 'node',
    setupFiles: ['./src/test/page-text.setup.ts'],
    env: {
      VITE_SITE_URL: 'https://example.test',
      VITE_ALLOW_INDEXING: 'true',
    },
    include: [
      'src/shared/lib/i18n/format.test.ts',
      'src/shared/lib/i18n/address.test.ts',
      'src/features/admin/lib/format.test.ts',
    ],
  },
});
