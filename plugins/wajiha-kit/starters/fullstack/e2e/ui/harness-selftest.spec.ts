// Proof that the harness can fail: each broken thing is planted on a page and must be reported. Without this, a
// guard or a measurement that stopped working would leave every other test green.
import { expect, test } from '../fixtures/app';
import { installGuard } from '../harness/guard';
import { measureLayout } from '../harness/measure';

test.describe('harness self-test @smoke', () => {
  test('the guard reports console errors, hydration warnings, exceptions and failed answers', async ({
    context,
    localized,
  }) => {
    const broken = await context.newPage();
    const guard = await installGuard(broken);
    await broken.goto(localized(''));
    await broken.evaluate(async () => {
      console.error('planted error');
      console.warn('planted: Hydration failed');
      setTimeout(() => {
        throw new Error('planted exception');
      }, 0);
      void Promise.reject(new Error('planted rejection'));
      await fetch('/planted-missing-file.json');
    });
    await expect
      .poll(() => guard.problems().join('\n'))
      .toMatch(
        /(?=[\s\S]*planted error)(?=[\s\S]*Hydration failed)(?=[\s\S]*planted exception)(?=[\s\S]*planted rejection)(?=[\s\S]*http 404)/u,
      );
    await broken.close();
  });

  test('the measurements report overflow, a CSS direction, a raw key and a missing alt', async ({
    context,
  }) => {
    const broken = await context.newPage();
    await broken.setContent(
      '<html dir="rtl"><body style="margin:0"><div style="width:3000px">wide</div>' +
        '<p style="direction:ltr">flipped</p><span>nav.home</span><img src="data:,"></body></html>',
    );
    const found = await measureLayout(broken, ['nav.home']);
    expect([...new Set(found.map((finding) => finding.check))].toSorted()).toEqual([
      'direction',
      'image-alt',
      'overflow',
      'raw-key',
    ]);
    await broken.close();
  });
});
