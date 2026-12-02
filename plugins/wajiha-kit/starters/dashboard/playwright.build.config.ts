// The same suite against the production build: `vite build` with the test environment baked in (VITE_* values are
// inlined at build time), then `vite preview`. It builds into dist-e2e, so the dist/ that check:bundle reads
// stays as it was.
import { defineConfig } from '@playwright/test';
import base from './playwright.config';

const server = Array.isArray(base.webServer)
  ? base.webServer[0]
  : base.webServer;
// Specs that need the dev server (they import source modules) skip on this flag.
process.env.E2E_BUILD = '1';
const PORT = Number(process.env.E2E_PORT ?? 3100);

// Spread, not defineConfig(base, ...): that appends the web servers, and two would start on one port.
export default defineConfig({
  ...base,
  webServer: {
    ...server,
    command: `npx vite build --outDir dist-e2e && npx vite preview --outDir dist-e2e --port ${PORT} --strictPort`,
    timeout: 300_000,
  },
});
