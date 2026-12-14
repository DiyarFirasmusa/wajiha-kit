import DOMPurify, { type Config } from 'dompurify';
import { useMemo } from 'react';

/*
 * The one place raw HTML reaches the page. `react/no-danger` is an error everywhere else, so a string of HTML from
 * the API (an article body, a description, a rich-text field) must come through here. Prefer storing the source
 * (markdown or editor JSON) and rendering it as React elements; use this only when HTML is unavoidable.
 *
 * It sanitises right before the sink with a narrow allowlist: the html profile only (no svg, no MathML), no style,
 * iframe, form or media tags, no event attributes (DOMPurify removes them), no style or target attribute, and links
 * limited to http, https, mailto, tel, a fragment or a site path. Keep `dompurify` pinned and updated: bypasses of
 * HTML sanitisers keep appearing. Do not change the string after it has been sanitised.
 */
export const SAFE_HTML_CONFIG: Config = {
  USE_PROFILES: { html: true },
  FORBID_TAGS: [
    'style',
    'iframe',
    'form',
    'input',
    'button',
    'textarea',
    'select',
    'svg',
    'math',
    'video',
    'audio',
  ],
  FORBID_ATTR: ['style', 'target'],
  ALLOWED_URI_REGEXP: /^(?:https?:|mailto:|tel:|#|\/(?!\/))/iu,
};

export function sanitizeHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    ...SAFE_HTML_CONFIG,
    RETURN_TRUSTED_TYPE: false,
  });
}

export function SafeHtml({
  html,
  className,
}: {
  html: string;
  className?: string;
}) {
  const clean = useMemo(() => sanitizeHtml(html), [html]);
  return (
    <div className={className} dangerouslySetInnerHTML={{ __html: clean }} />
  );
}
