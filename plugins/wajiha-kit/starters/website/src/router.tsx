import { createRouter } from '@tanstack/react-router';
import { createIsomorphicFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import type { i18n as I18n } from 'i18next';
import { NotFound } from '@/features/fallback/not-found';
import { DefaultCatchBoundary } from '@/features/fallback/route-error';
import { toInternalPath, toPublicPath } from '@/shared/lib/i18n/address';
import { createI18n } from '@/shared/lib/i18n/create-i18n';
import { ADDRESS, DEFAULT_LOCALE, localeFromPath, type Locale } from '@/shared/lib/i18n/languages';
import {
  addPageText,
  pageTextUsedBy,
  rememberPageText,
  type PageTextEntry,
} from '@/shared/lib/i18n/page-text';
import { nonceFor } from '@/shared/server/security-headers';
import { routeTree } from './routeTree.gen';

export type RouterContext = { i18n: I18n };

/** The language of the page being rendered, read from the URL on both sides so they always agree. */
const initialLocale = createIsomorphicFn()
  .server(
    (): Locale =>
      localeFromPath(toInternalPath(new URL(getRequest().url).pathname)) ?? DEFAULT_LOCALE,
  )
  .client((): Locale => localeFromPath(toInternalPath(window.location.pathname)) ?? DEFAULT_LOCALE);

/**
 * The router matches internal paths (/<language>/...). When ADDRESS writes public URLs another way (no default
 * prefix, trailing slashes), this translates in both directions; with the default style it is not installed.
 */
const ADDRESS_REWRITE =
  ADDRESS.prefixDefault && !ADDRESS.trailingSlash
    ? undefined
    : {
        input: ({ url }: { url: URL }) => {
          url.pathname = toInternalPath(url.pathname);
          return url;
        },
        output: ({ url }: { url: URL }) => {
          url.pathname = toPublicPath(url.pathname);
          return url;
        },
      };

/** The CSP nonce of the current server request (undefined in the browser). */
const requestNonce = createIsomorphicFn()
  .server((): string | undefined => nonceFor(getRequest()))
  .client((): string | undefined => undefined);

/** A new router per request: its i18n instance must never be shared between visitors. */
export function getRouter() {
  const nonce = requestNonce();
  const i18n = createI18n(initialLocale());
  return createRouter({
    routeTree,
    context: { i18n } satisfies RouterContext,
    // The page bundles the server rendered with go to the browser with the page, so hydration shows the same
    // text with no extra request (see src/shared/lib/i18n/page-text.ts).
    dehydrate: () => ({ pageText: pageTextUsedBy(i18n) }),
    hydrate: ({ pageText }: { pageText: PageTextEntry[] }) => {
      for (const entry of pageText) {
        addPageText(i18n, entry);
      }
      rememberPageText(pageText);
    },
    // The router's own trailing-slash redirect (307) would send an unknown URL to another unknown URL before
    // its 404. The one canonical spelling is enforced earlier, in src/start.ts, and only for pages that exist.
    trailingSlash: 'preserve',
    scrollRestoration: true,
    defaultPreload: 'intent',
    defaultPreloadStaleTime: 0,
    defaultErrorComponent: DefaultCatchBoundary,
    defaultNotFoundComponent: NotFound,
    ...(nonce === undefined ? {} : { ssr: { nonce } }),
    ...(ADDRESS_REWRITE === undefined ? {} : { rewrite: ADDRESS_REWRITE }),
  });
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
