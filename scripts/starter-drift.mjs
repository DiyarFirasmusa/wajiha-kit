// The three starters are copied out as separate projects, so shared code is duplicated on purpose. This check
// stops the copies from drifting apart silently. plugins/wajiha-kit/starters/shared-files.json says which files
// are the same file ("locked"), which hold the same code laid out by another formatter setting ("sameCode",
// compared without spaces and trailing commas), and which share a path but differ on purpose ("different",
// with the reason).
//
//   node scripts/starter-drift.mjs           check (run by validate-repo.sh)
//   node scripts/starter-drift.mjs --write   rewrite "locked" from what is on disk; new differences get an empty
//                                            reason that you must fill in before the check passes
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const STARTERS = ['dashboard', 'website', 'fullstack'];

/** The files worth comparing: tooling, tests, deploy files, root config and the shared locale format module. */
export function inScope(path) {
  return (
    !path.includes('/') ||
    /^(?:scripts|e2e|\.github|deploy)\//u.test(path) ||
    /(?:^|\/)lib\/i18n\/format(?:\.test)?\.ts$/u.test(path)
  );
}

/** path -> { starter: content with LF line ends }, for the paths that exist in two or more starters. */
export function sharedPaths(filesByStarter) {
  const paths = {};
  for (const [starter, files] of Object.entries(filesByStarter)) {
    for (const [path, content] of Object.entries(files)) {
      if (inScope(path)) {
        (paths[path] ??= {})[starter] = content.replaceAll('\r\n', '\n');
      }
    }
  }
  return Object.fromEntries(
    Object.entries(paths)
      .filter(([, copies]) => Object.keys(copies).length > 1)
      .sort(([a], [b]) => (a < b ? -1 : 1)),
  );
}

/** The groups of starters whose copy of one file is identical (only groups of two or more). */
function identicalGroups(copies) {
  const groups = new Map();
  for (const starter of STARTERS) {
    if (starter in copies) {
      groups.set(copies[starter], [...(groups.get(copies[starter]) ?? []), starter]);
    }
  }
  return {
    groups: [...groups.values()].filter((group) => group.length > 1),
    differs: groups.size > 1,
  };
}

/** The code of a file without the layout a formatter chooses: spaces, line breaks and trailing commas. */
export function code(content) {
  return content.replaceAll(/\s+/gu, '').replaceAll(/,(?=[)\]}>])/gu, '');
}

/** The starters whose copies hold the same code but not the same bytes (a formatter setting apart). */
function reformattedGroups(copies) {
  const groups = new Map();
  for (const starter of STARTERS) {
    if (starter in copies) {
      groups.set(code(copies[starter]), [...(groups.get(code(copies[starter])) ?? []), starter]);
    }
  }
  return [...groups.values()].filter(
    (group) => new Set(group.map((starter) => copies[starter])).size > 1,
  );
}

export function findDrift(filesByStarter, manifest) {
  const problems = [];
  const shared = sharedPaths(filesByStarter);
  const locked = manifest.locked ?? [];
  const different = manifest.different ?? {};

  for (const entry of locked) {
    const copies = entry.starters.map((starter) => filesByStarter[starter]?.[entry.path]);
    if (copies.some((content) => content === undefined)) {
      problems.push(`${entry.path}: locked for ${entry.starters.join(', ')}, but a copy is missing`);
    } else if (new Set(copies.map((content) => content.replaceAll('\r\n', '\n'))).size > 1) {
      problems.push(
        `${entry.path}: the copies in ${entry.starters.join(', ')} drifted apart; apply the change to every one, or record the difference`,
      );
    }
  }

  for (const entry of manifest.sameCode ?? []) {
    const copies = entry.starters.map((starter) => filesByStarter[starter]?.[entry.path]);
    if (copies.some((content) => content === undefined)) {
      problems.push(`${entry.path}: sameCode for ${entry.starters.join(', ')}, but a copy is missing`);
    } else if (new Set(copies.map((content) => code(content))).size > 1) {
      problems.push(
        `${entry.path}: the code in ${entry.starters.join(', ')} drifted apart (formatting aside); apply the change to every one`,
      );
    }
  }

  for (const [path, copies] of Object.entries(shared)) {
    const { groups, differs } = identicalGroups(copies);
    for (const group of groups) {
      const covered = locked.some(
        (entry) => entry.path === path && group.every((starter) => entry.starters.includes(starter)),
      );
      if (!covered) {
        problems.push(`${path}: identical in ${group.join(', ')} but not locked (run --write)`);
      }
    }
    for (const group of reformattedGroups(copies)) {
      const covered = (manifest.sameCode ?? []).some(
        (entry) => entry.path === path && group.every((starter) => entry.starters.includes(starter)),
      );
      if (!covered) {
        problems.push(`${path}: the same code in ${group.join(', ')} but not listed in "sameCode" (run --write)`);
      }
    }
    if (differs && !different[path]?.trim()) {
      problems.push(`${path}: differs between starters and no reason is recorded in "different"`);
    }
    if (!differs && path in different) {
      problems.push(`${path}: listed in "different" but every copy is the same now`);
    }
  }

  for (const path of Object.keys(different)) {
    if (!(path in shared)) {
      problems.push(`${path}: listed in "different" but fewer than two starters have it`);
    }
  }
  return problems;
}

/** The manifest that matches the files on disk; recorded reasons are kept. */
export function rewrite(filesByStarter, manifest) {
  const locked = [];
  const sameCode = [];
  const different = {};
  for (const [path, copies] of Object.entries(sharedPaths(filesByStarter))) {
    const { groups, differs } = identicalGroups(copies);
    for (const starters of reformattedGroups(copies)) {
      sameCode.push({ path, starters });
    }
    for (const starters of groups) {
      locked.push({ path, starters });
    }
    if (differs) {
      different[path] = manifest.different?.[path] ?? '';
    }
  }
  return { locked, sameCode, different };
}

function readStarters(root) {
  const base = join(root, 'plugins/wajiha-kit/starters');
  const listed = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '.'], {
    cwd: base,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  });
  const files = Object.fromEntries(STARTERS.map((starter) => [starter, {}]));
  for (const line of listed.split(/\r?\n/u)) {
    const [starter = '', ...rest] = line.split('/');
    const path = rest.join('/');
    if (starter in files && path !== '' && inScope(path) && existsSync(join(base, line))) {
      files[starter][path] = readFileSync(join(base, line), 'utf8');
    }
  }
  return files;
}

function main(argv) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const manifestPath = join(root, 'plugins/wajiha-kit/starters/shared-files.json');
  const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {};
  const files = readStarters(root);
  if (argv.includes('--write')) {
    writeFileSync(manifestPath, `${JSON.stringify(rewrite(files, manifest), null, 2)}\n`);
    console.log('wrote plugins/wajiha-kit/starters/shared-files.json');
    return 0;
  }
  const problems = findDrift(files, manifest);
  for (const problem of problems) {
    console.error(`✗ ${problem}`);
  }
  return problems.length === 0 ? 0 : 1;
}

if (process.argv[1] !== undefined && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exit(main(process.argv.slice(2)));
}
