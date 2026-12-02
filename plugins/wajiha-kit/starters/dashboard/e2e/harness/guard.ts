// What every end-to-end test watches without asking: console errors, hydration warnings, uncaught exceptions,
// unhandled rejections, CSP violations, responses of 400 and above, and requests that never got an answer.
// A test that provokes a failing answer on purpose says so with allow() before it happens; nothing is allowed
// globally, so a new 404 or 500 cannot hide behind an old exception.
import type { Page } from '@playwright/test';

export interface Allowance {
  status: number;
  /** Only answers whose URL matches; every URL when left out. */
  url?: RegExp;
}

export interface ConsoleEntry {
  type: string;
  text: string;
  /** The resource the browser blames for the line ('' when none). */
  url: string;
}

// React 19 and react-dom log mismatches in these words; some of them are warnings, not errors.
const HYDRATION =
  /hydrat|server rendered (?:HTML|text) did(?: not|n't) match|text content does not match|did not match what was rendered/iu;

export function isHydrationMessage(text: string): boolean {
  return HYDRATION.test(text);
}

export function isAllowed(
  allowances: readonly Allowance[],
  status: number,
  url: string,
): boolean {
  return allowances.some(
    (entry) =>
      entry.status === status &&
      (entry.url === undefined || entry.url.test(url)),
  );
}

/** The console lines that are problems: errors and hydration messages, minus the echo of an allowed answer. */
export function consoleProblems(
  entries: readonly ConsoleEntry[],
  allowedUrls: ReadonlySet<string>,
): string[] {
  return entries
    .filter((entry) => entry.type === 'error' || isHydrationMessage(entry.text))
    .filter(
      (entry) =>
        !(
          entry.text.startsWith('Failed to load resource') &&
          allowedUrls.has(entry.url)
        ),
    )
    .map((entry) => `console ${entry.type}: ${entry.text}`);
}

export interface Guard {
  allow(status: number, url?: RegExp): void;
  /** A request the test cuts on purpose (offline, aborted by a route). */
  allowFailure(url: RegExp): void;
  /** A console line the app is expected to log in this test. */
  allowConsole(text: RegExp): void;
  problems(): string[];
}

export async function installGuard(page: Page): Promise<Guard> {
  const allowances: Allowance[] = [];
  const allowedUrls = new Set<string>();
  const consoleEntries: ConsoleEntry[] = [];
  const other: string[] = [];
  const allowedFailures: RegExp[] = [];
  const allowedLines: RegExp[] = [];

  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (event) => {
      console.error(
        `CSP violation: ${event.violatedDirective} blocked ${event.blockedURI || 'inline'}`,
      );
    });
    window.addEventListener('unhandledrejection', (event) => {
      console.error(`unhandled rejection: ${String(event.reason)}`);
    });
  });
  page.on('console', (message) => {
    consoleEntries.push({
      type: message.type(),
      text: message.text(),
      url: message.location().url,
    });
  });
  page.on('pageerror', (error) => other.push(`pageerror: ${error.message}`));
  page.on('response', (response) => {
    const status = response.status();
    if (status < 400) {
      return;
    }
    if (isAllowed(allowances, status, response.url())) {
      allowedUrls.add(response.url());
    } else {
      other.push(
        `http ${status}: ${response.request().method()} ${response.url()}`,
      );
    }
  });
  page.on('requestfailed', (request) => {
    const reason = request.failure()?.errorText ?? 'unknown';
    // A navigation or a reload cancels what was still loading: that is not a failure of the app.
    if (
      reason !== 'net::ERR_ABORTED' &&
      !allowedFailures.some((url) => url.test(request.url()))
    ) {
      other.push(
        `request failed (${reason}): ${request.method()} ${request.url()}`,
      );
    }
  });

  return {
    allow(status, url) {
      allowances.push(url === undefined ? { status } : { status, url });
    },
    allowFailure(url) {
      allowedFailures.push(url);
    },
    allowConsole(text) {
      allowedLines.push(text);
    },
    problems() {
      const lines = consoleEntries.filter(
        (entry) => !allowedLines.some((text) => text.test(entry.text)),
      );
      return [...consoleProblems(lines, allowedUrls), ...other];
    },
  };
}
