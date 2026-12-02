import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const TEMPLATES = join(dirname(fileURLToPath(import.meta.url)), '..', 'plugins', 'wajiha-kit', 'templates');
const read = (file) => JSON.parse(readFileSync(file, 'utf8'));
const profile = read(join(TEMPLATES, 'shared', 'settings.wsl2-sandbox.json'));

test('the profile fails closed', () => {
  assert.equal(profile.sandbox.enabled, true);
  assert.equal(profile.sandbox.failIfUnavailable, true);
  assert.equal(profile.sandbox.allowUnsandboxedCommands, false);
  assert.equal(profile.permissions.disableBypassPermissionsMode, 'disable');
});

test('every folder the sandbox may not read is also denied to the file tools', () => {
  for (const path of profile.sandbox.filesystem.denyRead) {
    const rule = path === '/mnt' ? 'Read(//mnt/**)' : null;
    assert.ok(
      profile.permissions.deny.some((deny) => deny === rule || deny === `Read(${path}/**)` || deny === `Read(${path})`),
      `no Read deny rule for ${path}`,
    );
  }
});

test('it stays opt-in: no default template requires a sandbox', () => {
  for (const folder of readdirSync(TEMPLATES, { withFileTypes: true })) {
    if (!folder.isDirectory() || folder.name === 'shared') continue;
    const settings = read(join(TEMPLATES, folder.name, 'settings.json'));
    assert.notEqual(settings.sandbox?.failIfUnavailable, true, folder.name);
  }
});
