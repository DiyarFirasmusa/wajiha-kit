// The address scheme: how a page's public URL is written. Inside the app every path is "internal": it starts
// with the language (/ar/about), which is what the route tree matches. The public URL may differ in two ways,
// both set in ADDRESS (languages.ts):
//   - prefixDefault: false  -> the default language has no prefix (/about), the others keep theirs (/en/about)
//   - trailingSlash: true   -> every page URL ends with a slash (/en/about/)
// The router translates between the two forms (`rewrite` in src/router.tsx), and canonical URLs, hreflang, the
// sitemap and the server's 301 all print the public form. With the defaults the two forms are the same.
import { ADDRESS, DEFAULT_LOCALE, isLocale, type AddressStyle } from './languages.ts';

/** Files, assets and server functions keep their path: the address scheme is for pages only. */
function isPagePath(pathname: string): boolean {
  return (
    !pathname.startsWith('/assets/') &&
    !pathname.startsWith('/_') &&
    !/\.[a-z0-9]+$/i.test(pathname)
  );
}

/** Internal (/ar/about) to public (/about with no default prefix, /ar/about/ with trailing slashes). */
export function toPublicPath(internal: string, style: AddressStyle = ADDRESS): string {
  if (!isPagePath(internal)) {
    return internal;
  }
  let path = internal;
  const first = path.split('/')[1];
  if (!style.prefixDefault && first === DEFAULT_LOCALE) {
    path = path.slice(DEFAULT_LOCALE.length + 1) || '/';
  }
  if (style.trailingSlash && !path.endsWith('/')) {
    path = `${path}/`;
  }
  return path;
}

/** Public to internal: adds the default language when the URL has no language, drops a trailing slash. */
export function toInternalPath(pathname: string, style: AddressStyle = ADDRESS): string {
  if (!isPagePath(pathname)) {
    return pathname;
  }
  let path =
    style.trailingSlash && pathname.length > 1 ? pathname.replace(/\/+$/, '') || '/' : pathname;
  const first = path.split('/')[1]?.toLowerCase();
  if (!style.prefixDefault && !isLocale(first)) {
    path = path === '/' ? `/${DEFAULT_LOCALE}` : `/${DEFAULT_LOCALE}${path}`;
  }
  return path;
}
