import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SafeHtml, sanitizeHtml } from './safe-html';

const PAYLOADS: [string, string][] = [
  ['a script tag', '<p>hi</p><script>window.pwned = 1</script>'],
  ['an img onerror', '<img src="x" onerror="window.pwned = 1">'],
  ['an svg onload', '<svg onload="window.pwned = 1"><circle r="1" /></svg>'],
  ['a javascript: link', '<a href="javascript:window.pwned = 1">click</a>'],
  ['a data: link', '<a href="data:text/html;base64,PHNjcmlwdD4=">click</a>'],
  ['an iframe', '<iframe src="https://example.test"></iframe>'],
  ['a form', '<form action="https://example.test"><input name="a"></form>'],
  ['an inline style', '<p style="background:url(javascript:1)">x</p>'],
  ['a math element', '<math><mi xlink:href="javascript:1">x</mi></math>'],
  ['an event on a div', '<div onmouseover="window.pwned = 1">x</div>'],
];

describe('sanitizeHtml', () => {
  it.each(PAYLOADS)('removes %s', (_name, payload) => {
    const clean = sanitizeHtml(payload).toLowerCase();
    for (const bad of [
      '<script',
      'onerror',
      'onload',
      'onmouseover',
      'javascript:',
      'data:',
      '<iframe',
      '<form',
      '<svg',
      '<math',
      'style=',
    ]) {
      expect(clean).not.toContain(bad);
    }
  });

  it('keeps plain formatting and safe links', () => {
    const clean = sanitizeHtml(
      '<h2>Title</h2><p>One <strong>two</strong> <em>three</em></p><ul><li>a</li></ul><a href="https://example.test/a">link</a><a href="/news">site</a><a href="mailto:a@example.test">mail</a>',
    );
    expect(clean).toContain('<h2>Title</h2>');
    expect(clean).toContain('<strong>two</strong>');
    expect(clean).toContain('<li>a</li>');
    expect(clean).toContain('href="https://example.test/a"');
    expect(clean).toContain('href="/news"');
    expect(clean).toContain('href="mailto:a@example.test"');
  });

  it('refuses a protocol-relative link and drops target', () => {
    const clean = sanitizeHtml('<a href="//evil.test/x" target="_blank">x</a>');
    expect(clean).not.toContain('//evil.test');
    expect(clean).not.toContain('target');
  });

  it('keeps Arabic text as it is', () => {
    expect(sanitizeHtml('<p>مرحبا بالعالم</p>')).toBe('<p>مرحبا بالعالم</p>');
  });
});

describe('SafeHtml', () => {
  it('renders the clean HTML and no script', () => {
    const { container } = render(
      <SafeHtml
        html={'<p>ok</p><img src="x" onerror="window.pwned = 1">'}
        className="body"
      />,
    );
    expect(container.querySelector('p')?.textContent).toBe('ok');
    expect(container.querySelector('img')?.getAttribute('onerror')).toBeNull();
    expect(container.firstElementChild?.className).toBe('body');
  });
});
