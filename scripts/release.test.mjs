import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkRelease, parseChangelog, sectionFor, tagFor, verifyTag } from './release.mjs';

const CHANGELOG = [
  '# Changelog',
  '',
  'Intro text.',
  '',
  '## 1.2.0',
  'Newest.',
  '- one',
  '',
  '## 1.1.0',
  'Older.',
  '',
  '## Notes',
  'Not a version.',
  '',
].join('\n');

const ok = {
  pluginVersion: '1.2.0',
  marketplaceVersions: { 'wajiha-kit': '1.2.0' },
  changelog: CHANGELOG,
  previousTag: 'v1.1.0',
};

test('a consistent release has no problems', () => {
  assert.deepEqual(checkRelease(ok), []);
});

test('the parser reads version sections only and stops at other headings', () => {
  const sections = parseChangelog(CHANGELOG);
  assert.deepEqual(
    sections.map((section) => section.version),
    ['1.2.0', '1.1.0'],
  );
  assert.equal(sectionFor(CHANGELOG, '1.1.0'), 'Older.');
  assert.equal(sectionFor(CHANGELOG, '9.9.9'), null);
});

test('a version with no CHANGELOG section is reported', () => {
  const problems = checkRelease({ ...ok, pluginVersion: '1.3.0', marketplaceVersions: {} });
  assert.match(problems.join('\n'), /newest CHANGELOG section is 1\.2\.0, plugin\.json says 1\.3\.0/u);
});

test('a marketplace version that differs is reported', () => {
  const problems = checkRelease({ ...ok, marketplaceVersions: { 'wajiha-kit': '1.1.0' } });
  assert.match(problems.join('\n'), /marketplace\.json lists wajiha-kit 1\.1\.0/u);
});

test('a version that is not x.y.z is reported', () => {
  assert.match(checkRelease({ ...ok, pluginVersion: '1.2' }).join('\n'), /not x\.y\.z/u);
});

test('an empty section, a duplicate and the wrong order are reported', () => {
  const empty = checkRelease({ ...ok, changelog: '## 1.2.0\n\n## 1.1.0\nx\n' });
  assert.match(empty.join('\n'), /section for 1\.2\.0 is empty/u);

  const twice = checkRelease({ ...ok, changelog: '## 1.2.0\nx\n## 1.1.0\ny\n## 1.2.0\nz\n' });
  assert.match(twice.join('\n'), /two sections for 1\.2\.0/u);

  const unordered = checkRelease({ ...ok, changelog: '## 1.2.0\nx\n## 1.3.0\ny\n' });
  assert.match(unordered.join('\n'), /not newest first/u);
});

test('a version older than the newest tag is reported', () => {
  const problems = checkRelease({ ...ok, previousTag: 'v1.5.0' });
  assert.match(problems.join('\n'), /older than the tag v1\.5\.0/u);
});

test('the tag must be v plus the plugin version', () => {
  assert.equal(tagFor('1.2.0'), 'v1.2.0');
  assert.equal(verifyTag('v1.2.0', '1.2.0'), null);
  assert.match(verifyTag('v1.2.1', '1.2.0') ?? '', /expected v1\.2\.0/u);
  assert.match(verifyTag('1.2.0', '1.2.0') ?? '', /expected v1\.2\.0/u);
});
