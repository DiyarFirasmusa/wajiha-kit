// Phone checks on the rendered page: a control smaller than the WCAG 2.2 minimum (24 px) or covered by something else
// is a finding; a control between 24 and 44 px is a note. Each one names the element, so the fix does not start with a search.
import type { Page } from '@playwright/test';

export interface MobileFinding {
  check: 'tap-target' | 'covered-control';
  selector: string;
  detail: string;
}

export interface MobileReport {
  findings: MobileFinding[];
  notes: MobileFinding[];
}

export async function measureMobile(page: Page): Promise<MobileReport> {
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  return page.evaluate(() => {
    const CAP = 20;
    const MIN = 24;
    const COMFORT = 44;
    const findings: MobileFinding[] = [];
    const notes: MobileFinding[] = [];
    const add = (
      list: MobileFinding[],
      check: MobileFinding['check'],
      element: Element,
      detail: string,
      cover?: Element,
    ): void => {
      const describe = (target: Element): string => {
        const parts: string[] = [];
        let node: Element | null = target;
        while (node && node !== document.body && parts.length < 3) {
          const classes = [...node.classList].slice(0, 2).join('.');
          parts.unshift(
            `${node.localName}${node.id ? `#${node.id}` : ''}${classes ? `.${classes}` : ''}`,
          );
          node = node.parentElement;
        }
        return parts.join(' > ');
      };
      if (list.length < CAP) {
        list.push({
          check,
          selector: describe(element),
          detail: cover ? `${detail} ${describe(cover)}` : detail,
        });
      }
    };
    const controls = document.body.querySelectorAll(
      'a[href], button, [role="button"], [role="tab"], [role="menuitem"], input:not([type="hidden"]), select, textarea',
    );
    for (const element of controls) {
      const box = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      if (
        box.width === 0 ||
        box.height === 0 ||
        style.visibility === 'hidden' ||
        Number(style.opacity) === 0 ||
        element.closest('[aria-hidden="true"], [inert]')
      ) {
        continue;
      }
      const inText =
        element.localName === 'a' && element.closest('p, li, label, td');
      const field = element.matches(
        'input:not([type="checkbox"]):not([type="radio"]), select, textarea',
      );
      if (!inText && !(field && box.width >= MIN && box.height >= MIN)) {
        const size = `${Math.round(box.width)}x${Math.round(box.height)}px`;
        if (box.width < MIN || box.height < MIN) {
          add(
            findings,
            'tap-target',
            element,
            `${size}, the minimum is ${MIN}x${MIN}px`,
          );
        } else if (box.width < COMFORT || box.height < COMFORT) {
          add(
            notes,
            'tap-target',
            element,
            `${size}, comfortable is ${COMFORT}x${COMFORT}px`,
          );
        }
      }
      if (
        box.top >= 0 &&
        box.bottom <= window.innerHeight &&
        box.left >= 0 &&
        box.right <= window.innerWidth
      ) {
        const coverOf = (): Element | null => {
          const now = element.getBoundingClientRect();
          const top = document.elementFromPoint(
            now.left + now.width / 2,
            now.top + now.height / 2,
          );
          return top && !element.contains(top) && !top.contains(element)
            ? top
            : null;
        };
        // Behind the sticky column of a table that scrolls sideways is fine
        // when scrolling the table brings the control out.
        if (coverOf()) {
          element.scrollIntoView({
            behavior: 'instant',
            block: 'nearest',
            inline: 'center',
          });
        }
        const cover = coverOf();
        if (cover) {
          add(
            findings,
            'covered-control',
            element,
            'covered at its centre by',
            cover,
          );
        }
      }
    }
    return { findings, notes };
  });
}
