// Layout and direction checks on the rendered page. Each finding names the element, so the fix does not start
// with a search. The list is capped: one broken wrapper would otherwise repeat for every child.
import type { Page } from '@playwright/test';

export interface LayoutFinding {
  check: 'overflow' | 'direction' | 'raw-key' | 'image-alt';
  selector: string;
  detail: string;
}

/** The text keys of the locale files ('group.name'): on screen, one of them means a missing translation. */
export function flattenKeys(
  strings: Record<string, Record<string, string>>,
): string[] {
  return Object.entries(strings).flatMap(([group, names]) =>
    Object.keys(names).map((name) => `${group}.${name}`),
  );
}

export async function measureLayout(
  page: Page,
  keys: readonly string[],
): Promise<LayoutFinding[]> {
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  return page.evaluate(
    (rawKeys) => {
      const CAP = 20;
      const found: LayoutFinding[] = [];
      const root = document.documentElement;
      const describe = (element: Element): string => {
        const parts: string[] = [];
        let node: Element | null = element;
        while (node && node !== document.body && parts.length < 4) {
          const classes = [...node.classList].slice(0, 2).join('.');
          parts.unshift(
            `${node.localName}${node.id ? `#${node.id}` : ''}${classes ? `.${classes}` : ''}`,
          );
          node = node.parentElement;
        }
        return parts.join(' > ');
      };
      const add = (
        check: LayoutFinding['check'],
        element: Element,
        detail: string,
      ): void => {
        if (found.length < CAP) {
          found.push({ check, selector: describe(element), detail });
        }
      };
      const visible = (element: Element): boolean => {
        const box = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return box.width > 0 && box.height > 0 && style.visibility !== 'hidden';
      };
      const clipped = (element: Element): boolean => {
        for (
          let node = element.parentElement;
          node && node !== root;
          node = node.parentElement
        ) {
          if (getComputedStyle(node).overflowX !== 'visible') {
            return true;
          }
        }
        return false;
      };

      const elements = [...document.body.querySelectorAll('*')];
      const pageDirection = getComputedStyle(root).direction;
      const sideways = root.scrollWidth - root.clientWidth > 0;
      for (const element of elements) {
        if (element.closest('svg') && element.localName !== 'svg') {
          continue;
        }
        if (sideways && visible(element) && !clipped(element)) {
          const box = element.getBoundingClientRect();
          const past = Math.max(box.right - root.clientWidth, -box.left);
          if (past > 1) {
            add(
              'overflow',
              element,
              `${Math.round(past)}px past the screen edge`,
            );
          }
        }
        // A direction that differs from the page's must be stated in the markup (dir="ltr" on a phone number);
        // one that comes from CSS flips silently with the language.
        if (
          getComputedStyle(element).direction !== pageDirection &&
          !element.parentElement?.closest('[dir]:not(html)') &&
          !element.matches('[dir]') &&
          !['input', 'textarea'].includes(element.localName)
        ) {
          add(
            'direction',
            element,
            `${getComputedStyle(element).direction} without a dir attribute`,
          );
        }
        if (element.localName === 'img' && !element.hasAttribute('alt')) {
          add('image-alt', element, 'img without an alt attribute');
        }
      }

      const keySet = new Set(rawKeys);
      const walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT,
      );
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const text = node.textContent?.trim() ?? '';
        const parent = node.parentElement;
        if (parent && keySet.has(text)) {
          add('raw-key', parent, text);
        }
      }
      return found;
    },
    [...keys],
  );
}
