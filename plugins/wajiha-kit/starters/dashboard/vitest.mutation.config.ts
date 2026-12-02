import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'jsdom',
    environmentOptions: { jsdom: { url: 'http://localhost:3000' } },
    setupFiles: ['./src/test/setup.ts'],
    env: {
      VITE_ENV: 'test',
      VITE_API_BASE_URL: 'http://api.test',
      VITE_AUTH_BASE_URL: 'http://auth.test',
    },
    include: [
      'src/features/dashboard/home/utils/chart-scale.test.ts',
      'src/features/dashboard/home/utils/relative-time.test.ts',
      'src/features/dashboard/categories/utils/category-tree.test.ts',
      'src/features/dashboard/categories/utils/option-order.test.ts',
    ],
  },
});
