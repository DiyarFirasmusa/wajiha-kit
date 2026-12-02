// The release flow of the kit, as small checkable pieces. Nothing here pushes: the tag is made by hand (or by `tag`
// below) and pushed by a person; the release workflow then checks the tag and publishes the notes.
//
//   node scripts/release.mjs check            version, marketplace and CHANGELOG agree (also run by validate-repo.sh)
//   node scripts/release.mjs notes [version]  prints the CHANGELOG section of a version (default: the current one)
//   node scripts/release.mjs tag              checks, then makes the local annotated tag vX.Y.Z and prints the push line
//   node scripts/release.mjs verify-tag <tag> fails unless the tag is vX.Y.Z of the current version (the workflow runs it)
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/u;
const HEADING = /^## (\d+\.\d+\.\d+)\s*$/u;

/** The version headings of a changelog in file order, with the first line of text under each. */
export function parseChangelog(text) {
  const sections = [];
  let current = null;
  text.split(/\r?\n/u).forEach((line, index) => {
    const found = HEADING.exec(line);
    if (found) {
      current = { version: found[1], line: index, body: [] };
      sections.push(current);
    } else if (line.startsWith('## ')) {
      current = null;
    } else if (current !== null) {
      current.body.push(line);
    }
  });
  return sections;
}

function compare(a, b) {
  const left = a.split('.').map(Number);
  const right = b.split('.').map(Number);
  for (let part = 0; part < 3; part += 1) {
    if (left[part] !== right[part]) {
      return left[part] - right[part];
    }
  }
  return 0;
}

/**
 * Everything that must agree before a release: returns a list of problems (empty when the release is ready).
 * `previousTag` is the newest existing version tag, or null.
 */
export function checkRelease({ pluginVersion, marketplaceVersions, changelog, previousTag }) {
  const problems = [];
  if (!SEMVER.test(pluginVersion ?? '')) {
    problems.push(`plugin.json version "${pluginVersion}" is not x.y.z`);
    return problems;
  }
  for (const [name, version] of Object.entries(marketplaceVersions)) {
    if (version !== pluginVersion) {
      problems.push(`marketplace.json lists ${name} ${version}, plugin.json says ${pluginVersion}`);
    }
  }
  const sections = parseChangelog(changelog);
  const versions = sections.map((section) => section.version);
  if (versions.length === 0) {
    problems.push('CHANGELOG.md has no "## x.y.z" section');
    return problems;
  }
  if (versions[0] !== pluginVersion) {
    problems.push(
      `the newest CHANGELOG section is ${versions[0]}, plugin.json says ${pluginVersion} (newest first, one section per version)`,
    );
  }
  const duplicate = versions.find((version, index) => versions.indexOf(version) !== index);
  if (duplicate !== undefined) {
    problems.push(`CHANGELOG.md has two sections for ${duplicate}`);
  }
  for (let index = 1; index < versions.length; index += 1) {
    if (compare(versions[index - 1], versions[index]) <= 0) {
      problems.push(`CHANGELOG.md is not newest first: ${versions[index - 1]} comes before ${versions[index]}`);
      break;
    }
  }
  const current = sections.find((section) => section.version === pluginVersion);
  if (current !== undefined && current.body.join('').trim() === '') {
    problems.push(`the CHANGELOG section for ${pluginVersion} is empty`);
  }
  if (previousTag !== null && previousTag !== undefined) {
    const previous = previousTag.replace(/^v/u, '');
    if (SEMVER.test(previous) && compare(pluginVersion, previous) < 0) {
      problems.push(`plugin.json ${pluginVersion} is older than the tag ${previousTag}`);
    }
  }
  return problems;
}

/** The text of one version's section, without its heading and with blank edges removed. */
export function sectionFor(changelog, version) {
  const found = parseChangelog(changelog).find((section) => section.version === version);
  return found === undefined ? null : found.body.join('\n').trim();
}

/** The tag a version is released as. */
export function tagFor(version) {
  return `v${version}`;
}

/** Why a tag may not be released, or null when it is the tag of the current version. */
export function verifyTag(tag, pluginVersion) {
  if (tag !== tagFor(pluginVersion)) {
    return `the tag is ${tag}, but plugin.json is at ${pluginVersion} (expected ${tagFor(pluginVersion)})`;
  }
  return null;
}

function newestVersionTag(root) {
  try {
    const tags = execFileSync('git', ['tag', '--list', 'v*'], { cwd: root, encoding: 'utf8' })
      .split(/\r?\n/u)
      .filter((tag) => SEMVER.test(tag.replace(/^v/u, '')));
    tags.sort((a, b) => compare(a.slice(1), b.slice(1)));
    return tags.at(-1) ?? null;
  } catch {
    return null;
  }
}

function load(root) {
  const plugin = JSON.parse(
    readFileSync(join(root, 'plugins/wajiha-kit/.claude-plugin/plugin.json'), 'utf8'),
  );
  const marketplacePath = join(root, '.claude-plugin/marketplace.json');
  const marketplace = existsSync(marketplacePath)
    ? JSON.parse(readFileSync(marketplacePath, 'utf8'))
    : { plugins: [] };
  const marketplaceVersions = {};
  for (const entry of marketplace.plugins ?? []) {
    if (entry.name === plugin.name && entry.version !== undefined) {
      marketplaceVersions[entry.name] = entry.version;
    }
  }
  return {
    pluginVersion: plugin.version,
    marketplaceVersions,
    changelog: readFileSync(join(root, 'CHANGELOG.md'), 'utf8'),
  };
}

function git(root, ...args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
}

function main(argv) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const [command, argument] = argv;
  const data = load(root);

  if (command === 'check') {
    const problems = checkRelease({ ...data, previousTag: newestVersionTag(root) });
    for (const problem of problems) {
      console.error(`✗ ${problem}`);
    }
    return problems.length === 0 ? 0 : 1;
  }

  if (command === 'notes') {
    const version = argument ?? data.pluginVersion;
    const notes = sectionFor(data.changelog, version);
    if (notes === null) {
      console.error(`✗ CHANGELOG.md has no section for ${version}`);
      return 1;
    }
    console.log(notes);
    return 0;
  }

  if (command === 'verify-tag') {
    const reason = argument === undefined ? 'no tag given' : verifyTag(argument, data.pluginVersion);
    if (reason !== null) {
      console.error(`✗ ${reason}`);
      return 1;
    }
    return 0;
  }

  if (command === 'tag') {
    const problems = checkRelease({ ...data, previousTag: newestVersionTag(root) });
    const tag = tagFor(data.pluginVersion);
    if (git(root, 'status', '--porcelain') !== '') {
      problems.push('the working tree is not clean; commit or stash first');
    }
    if (newestVersionTag(root) === tag) {
      problems.push(`the tag ${tag} already exists`);
    }
    if (problems.length > 0) {
      for (const problem of problems) {
        console.error(`✗ ${problem}`);
      }
      return 1;
    }
    git(root, 'tag', '-a', tag, '-m', `wajiha-kit ${data.pluginVersion}`);
    console.log(`created ${tag} on ${git(root, 'rev-parse', '--short', 'HEAD')}`);
    console.log(`publish it with:  git push origin ${tag}`);
    return 0;
  }

  console.error('usage: node scripts/release.mjs check | notes [version] | verify-tag <tag> | tag');
  return 2;
}

if (process.argv[1] !== undefined && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exit(main(process.argv.slice(2)));
}
