import { describe, expect, it } from 'vitest';
import { consoleProblems, isAllowed, isHydrationMessage } from './guard';

describe('e2e guard', () => {
  it('recognises the hydration messages React logs', () => {
    expect(
      isHydrationMessage(
        "Hydration failed because the server rendered HTML didn't match",
      ),
    ).toBe(true);
    expect(
      isHydrationMessage('A tree hydrated but some attributes did not match'),
    ).toBe(true);
    expect(
      isHydrationMessage('Text content does not match server-rendered HTML.'),
    ).toBe(true);
    expect(isHydrationMessage('Download the React DevTools')).toBe(false);
  });

  it('allows an answer only for the status and URL a test named', () => {
    const rules = [{ status: 404, url: /\/missing$/u }, { status: 500 }];
    expect(isAllowed(rules, 404, 'http://x/missing')).toBe(true);
    expect(isAllowed(rules, 404, 'http://x/other')).toBe(false);
    expect(isAllowed(rules, 500, 'http://x/anything')).toBe(true);
    expect(isAllowed(rules, 403, 'http://x/missing')).toBe(false);
  });

  it('reports errors and hydration warnings, and ignores plain warnings and logs', () => {
    const problems = consoleProblems(
      [
        { type: 'error', text: 'boom', url: '' },
        { type: 'warning', text: 'Hydration mismatch', url: '' },
        { type: 'warning', text: 'deprecated thing', url: '' },
        { type: 'log', text: 'hello', url: '' },
      ],
      new Set(),
    );
    expect(problems).toEqual([
      'console error: boom',
      'console warning: Hydration mismatch',
    ]);
  });

  it('drops the browser line for an allowed answer only', () => {
    const line =
      'Failed to load resource: the server responded with a status of 404';
    const entries = [
      { type: 'error', text: line, url: 'http://x/a' },
      { type: 'error', text: line, url: 'http://x/b' },
    ];
    expect(consoleProblems(entries, new Set(['http://x/a']))).toEqual([
      `console error: ${line}`,
    ]);
  });
});
