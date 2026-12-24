// Proof that the harness can fail: each broken thing is planted on a page and must be reported.
import { expect, test } from './fixtures/app';
import { installGuard } from './harness/guard';
import { measureLayout } from './harness/measure';
import { measureMobile } from './harness/mobile';

// A 300 px box that scrolls sideways, in it a row: a sort button, then a sticky last cell that lies over the button.
function tableRow(width: number, cellMargin: string): string {
  return (
    `<html><body style="margin:0"><div style="width:300px;overflow-x:auto"><div style="display:flex;width:${width}px">` +
    '<button style="flex:none;width:80px;height:60px;margin-left:215px">sort</button>' +
    `<div style="position:sticky;right:0;flex:none;width:90px;height:60px;margin-left:${cellMargin};background:red"></div>` +
    '</div></div></body></html>'
  );
}

test.describe('harness self-test @smoke', () => {
  test('the guard reports console errors, exceptions and failed answers', async ({
    context,
  }) => {
    const broken = await context.newPage();
    const guard = await installGuard(broken);
    await broken.goto('/login');
    await broken.evaluate(async () => {
      console.error('planted error');
      setTimeout(() => {
        throw new Error('planted exception');
      }, 0);
      void Promise.reject(new Error('planted rejection'));
      await fetch('/planted-missing-file.json', { method: 'POST' });
    });
    await expect
      .poll(() => guard.problems().join('\n'))
      .toMatch(
        /(?=[\s\S]*planted error)(?=[\s\S]*planted exception)(?=[\s\S]*planted rejection)(?=[\s\S]*http 404)/u,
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
    expect(
      [...new Set(found.map((finding) => finding.check))].toSorted(),
    ).toEqual(['direction', 'image-alt', 'overflow', 'raw-key']);
    await broken.close();
  });

  test('the phone measurements report a tiny control, a covered control and a comfortable-size note', async ({
    context,
  }) => {
    const broken = await context.newPage();
    await broken.setContent(
      '<html><body style="margin:0">' +
        '<button style="width:16px;height:16px">x</button>' +
        '<button style="position:absolute;top:100px;left:10px;width:80px;height:60px">covered</button>' +
        '<div style="position:fixed;top:90px;left:0;right:0;height:80px;background:red;z-index:5"></div>' +
        '<button style="width:30px;height:30px">ok</button></body></html>',
    );
    const report = await measureMobile(broken);
    expect(
      [...new Set(report.findings.map((finding) => finding.check))].toSorted(),
    ).toEqual(['covered-control', 'tap-target']);
    expect(report.notes.map((note) => note.check)).toEqual(['tap-target']);
    await broken.close();
  });

  test('a control behind a sticky column is reported only when scrolling cannot bring it out', async ({
    context,
  }) => {
    const table = await context.newPage();
    await table.setContent(tableRow(600, 'auto'));
    expect((await measureMobile(table)).findings).toEqual([]);
    await table.setContent(tableRow(300, '-85px'));
    expect(
      (await measureMobile(table)).findings.map((finding) => finding.check),
    ).toEqual(['covered-control']);
    await table.close();
  });
});
