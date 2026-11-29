import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// The dom project shares one jsdom per worker (isolate: false), so everything a test can leave behind is
// reset here: the rendered tree, storage and the theme attribute.
afterEach(() => {
  cleanup();
  window.localStorage.clear();
  window.sessionStorage.clear();
  document.documentElement.removeAttribute('data-theme');
});

// jsdom has no matchMedia; toggleTheme reads it.
if (typeof window !== 'undefined' && typeof window.matchMedia !== 'function') {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }),
  });
}

// jsdom has no layout, so these browser APIs are missing too. Each stub does nothing and never fires: a test
// that needs one to fire (a reveal on scroll, a size change) drives it with its own mock.
if (typeof window !== 'undefined') {
  class NoopObserver {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
    takeRecords(): [] {
      return [];
    }
  }
  for (const name of ['ResizeObserver', 'IntersectionObserver'] as const) {
    if (typeof window[name] !== 'function') {
      Object.defineProperty(window, name, { writable: true, value: NoopObserver });
    }
  }
  // jsdom defines scrollTo but logs "Not implemented" on every call.
  Object.defineProperty(window, 'scrollTo', { writable: true, value: vi.fn() });
  Element.prototype.scrollIntoView ??= vi.fn();
}
