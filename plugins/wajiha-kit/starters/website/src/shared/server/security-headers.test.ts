import { describe, expect, it } from 'vitest';
import {
  bodySizeProblem,
  cacheControlFor,
  canonicalRedirect,
  MAX_SERVER_FN_BODY_BYTES,
  contentSecurityPolicy,
  createNonce,
  nonceFor,
  rememberNonce,
  robotsHeader,
  securityHeaders,
  THIRD_PARTY,
} from './security-headers';

const prod = { nonce: 'abc123', isDev: false, upgradeInsecureRequests: true };

describe('contentSecurityPolicy', () => {
  it('allows only the site itself, plus the request nonce for scripts', () => {
    const csp = contentSecurityPolicy(prod);
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("script-src 'self' 'nonce-abc123'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain('upgrade-insecure-requests');
  });

  it('never allows inline or eval scripts in production', () => {
    const csp = contentSecurityPolicy(prod);
    expect(csp).not.toContain("'unsafe-inline'");
    expect(csp).not.toContain("'unsafe-eval'");
    expect(csp).not.toContain('data:');
    expect(csp).not.toContain('ws:');
  });

  it('allows eval, inline styles and websockets only in development', () => {
    const csp = contentSecurityPolicy({ ...prod, isDev: true });
    expect(csp).toContain("'unsafe-eval'");
    expect(csp).toContain('ws:');
  });

  it('only upgrades requests when the site is served over HTTPS', () => {
    expect(contentSecurityPolicy({ ...prod, upgradeInsecureRequests: false })).not.toContain(
      'upgrade-insecure-requests',
    );
  });

  it('adds a third party only through the named constants', () => {
    THIRD_PARTY.script.push('https://analytics.example.test');
    try {
      expect(contentSecurityPolicy(prod)).toContain('https://analytics.example.test');
    } finally {
      THIRD_PARTY.script.pop();
    }
    expect(contentSecurityPolicy(prod)).not.toContain('analytics.example.test');
  });
});

describe('securityHeaders', () => {
  const headers = securityHeaders({ ...prod, mode: 'enforce', isProd: true });

  it('sends the full set in production', () => {
    expect(headers['X-Content-Type-Options']).toBe('nosniff');
    expect(headers['X-Frame-Options']).toBe('DENY');
    expect(headers['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
    expect(headers['Permissions-Policy']).toContain('camera=()');
    expect(headers['Cross-Origin-Opener-Policy']).toBe('same-origin');
    expect(headers['Strict-Transport-Security']).toMatch(/^max-age=\d+; includeSubDomains/);
    expect(headers['Content-Security-Policy']).toContain('default-src');
  });

  it('report-only mode uses the report-only header name and not the enforcing one', () => {
    const reportOnly = securityHeaders({ ...prod, mode: 'report-only', isProd: true });
    expect(reportOnly['Content-Security-Policy-Report-Only']).toContain('default-src');
    expect(reportOnly['Content-Security-Policy']).toBeUndefined();
  });

  it('no HSTS outside production', () => {
    expect(
      securityHeaders({ ...prod, mode: 'enforce', isProd: false })['Strict-Transport-Security'],
    ).toBeUndefined();
  });
});

describe('nonces', () => {
  it('are unique and 128 bits', () => {
    const a = createNonce();
    const b = createNonce();
    expect(a).not.toBe(b);
    expect(atob(a)).toHaveLength(16);
  });

  it('are remembered per request object', () => {
    const request = new Request('https://example.test/');
    expect(nonceFor(request)).toBeUndefined();
    rememberNonce(request, 'n1');
    expect(nonceFor(request)).toBe('n1');
    expect(nonceFor(new Request('https://example.test/'))).toBeUndefined();
  });
});

describe('canonicalRedirect', () => {
  const PAGES = new Set(['about', 'news', 'contact']);
  const target = (path: string) =>
    canonicalRedirect(new URL(`https://example.test${path}`), 'GET', PAGES);

  it('redirects uppercase and trailing slashes to the one spelling, keeping the query', () => {
    expect(target('/AR/About')).toBe('/ar/about');
    expect(target('/ar/about/')).toBe('/ar/about');
    expect(target('/ar/News/?page=2')).toBe('/ar/news?page=2');
  });

  it('lowercases only the language prefix and the static page segments; a slug keeps its case', () => {
    expect(target('/AR/NEWS/Q4-Plan')).toBe('/ar/news/Q4-Plan');
    expect(target('/en/news/Q4-Plan')).toBeUndefined();
    expect(target('/en/news/Q4-Plan/')).toBe('/en/news/Q4-Plan');
    expect(target('/en/News/Q4-Plan?x=1')).toBe('/en/news/Q4-Plan?x=1');
  });

  it('an unknown segment is a slug: it is not lowercased (and then answers 404)', () => {
    expect(target('/ar/Nothing')).toBeUndefined();
  });

  it('writes the hex of percent-escapes in uppercase, once, and never loops', () => {
    const lower = '/ar/news/%d9%85%d9%82%d8%a7%d9%84';
    const upper = '/ar/news/%D9%85%D9%82%D8%A7%D9%84';
    expect(target(lower)).toBe(upper);
    expect(target(upper)).toBeUndefined();
    // A raw Arabic slug is normalised by URL to uppercase hex: no redirect at all.
    expect(target('/ar/news/مقال')).toBeUndefined();
  });

  it('leaves canonical paths, the root, assets and server functions alone', () => {
    expect(target('/ar/about')).toBeUndefined();
    expect(target('/')).toBeUndefined();
    expect(target('/assets/Styles-AbC123.css')).toBeUndefined();
    expect(target('/_serverFn/AbCdEf')).toBeUndefined();
    expect(target('/Favicon.SVG')).toBeUndefined();
  });

  it('never answers with a protocol-relative Location (another host)', () => {
    expect(target('//evil.example/')).toBe('/evil.example');
    expect(target('///Evil/x')).toBe('/evil/x');
    expect(target('//')).toBe('/');
    expect(target('/ar//x')).toBe('/ar/x');
  });

  it('collapses repeated slashes together with the other fixes, in one hop', () => {
    expect(target('/AR//About//')).toBe('/ar/about');
    expect(target('/ar///news')).toBe('/ar/news');
  });

  it('only redirects GET and HEAD: a 301 would turn a POST into a GET and drop the body', () => {
    const url = new URL('https://example.test/AR/contact/');
    expect(canonicalRedirect(url, 'GET', PAGES)).toBe('/ar/contact');
    expect(canonicalRedirect(url, 'HEAD', PAGES)).toBe('/ar/contact');
    expect(canonicalRedirect(url, 'POST')).toBeUndefined();
    expect(canonicalRedirect(url, 'PUT')).toBeUndefined();
  });
});

describe('bodySizeProblem', () => {
  const post = (path: string, headers: Record<string, string>) =>
    new Request(`https://example.test${path}`, { method: 'POST', headers });

  it('lets small server function bodies and every other request through', () => {
    expect(bodySizeProblem(post('/_serverFn/abc', { 'content-length': '900' }))).toBeUndefined();
    expect(bodySizeProblem(new Request('https://example.test/_serverFn/abc'))).toBeUndefined();
    expect(bodySizeProblem(post('/ar/contact', {}))).toBeUndefined();
  });

  it('refuses a body over the limit (413) or without a length (411)', () => {
    const tooBig = String(MAX_SERVER_FN_BODY_BYTES + 1);
    expect(bodySizeProblem(post('/_serverFn/abc', { 'content-length': tooBig }))).toBe(413);
    expect(bodySizeProblem(post('/_serverFn/abc', { 'content-length': 'lots' }))).toBe(413);
    expect(bodySizeProblem(post('/_serverFn/abc', {}))).toBe(411);
  });
});

describe('cacheControlFor', () => {
  const html = {
    pathname: '/ar',
    status: 200,
    contentType: 'text/html; charset=utf-8',
    existing: null,
  };

  it('keeps pages out of shared caches (the nonce is per response)', () => {
    expect(cacheControlFor(html)).toBe('private, no-cache');
  });

  it('never stores a failed page or a server function answer', () => {
    expect(cacheControlFor({ ...html, status: 404 })).toBe('no-store');
    expect(cacheControlFor({ ...html, status: 500 })).toBe('no-store');
    expect(
      cacheControlFor({ ...html, pathname: '/_serverFn/abc', contentType: 'application/json' }),
    ).toBe('no-store');
  });

  it('leaves a header the response already has, and other file types, alone', () => {
    expect(cacheControlFor({ ...html, existing: 'public, max-age=60' })).toBeUndefined();
    expect(cacheControlFor({ ...html, contentType: 'text/plain; charset=utf-8' })).toBeUndefined();
    expect(cacheControlFor({ ...html, contentType: null })).toBeUndefined();
  });
});

describe('robotsHeader', () => {
  it('is noindex for failed responses and for sites that may not be indexed', () => {
    expect(robotsHeader({ allowIndexing: true, status: 200 })).toBeUndefined();
    expect(robotsHeader({ allowIndexing: true, status: 404 })).toBe('noindex, nofollow');
    expect(robotsHeader({ allowIndexing: true, status: 500 })).toBe('noindex, nofollow');
    expect(robotsHeader({ allowIndexing: false, status: 200 })).toBe('noindex, nofollow');
  });
});
