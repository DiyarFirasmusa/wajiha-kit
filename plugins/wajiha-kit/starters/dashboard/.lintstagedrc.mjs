import { execFileSync } from 'node:child_process';

// lint-staged runs each command once per chunk of files. Windows refuses a command line over ~8,000
// characters, so a big commit (the first commit of a new project stages hundreds of files) used to fail with
// "The command line is too long" when every file went on one line. 30 files a chunk stays far below it.
const CHUNK = 30;

/** @param {string} command @returns {(files: string[]) => string[]} */
const chunked = (command) => (files) => {
  const commands = [];
  for (let start = 0; start < files.length; start += CHUNK) {
    const part = files
      .slice(start, start + CHUNK)
      .map((file) => JSON.stringify(file));
    commands.push(`${command} ${part.join(' ')}`);
  }
  return commands;
};

// On Windows lint-staged cuts a long file list into parts, calls the functions below once per part and runs the parts at
// the same time: a first commit started about twenty test runs at once, most of them over the same tests. So the staged
// files are counted here, and past one chunk the whole suite runs instead, once. `--concurrent 2` in .husky/pre-commit
// keeps the formatter and the linter from starting for every part together.
const stagedCode = execFileSync(
  'git',
  ['diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z'],
  { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
)
  .split('\0')
  .filter((file) => /\.(js|jsx|ts|tsx)$/.test(file)).length;
let suiteQueued = false;

/** @param {string[]} files @returns {string[]} */
const tests = (files) => {
  if (stagedCode <= CHUNK) {
    return chunked('vitest related --run --passWithNoTests')(files);
  }
  if (suiteQueued) {
    return [];
  }
  suiteQueued = true;
  return ['vitest run --passWithNoTests'];
};

export default {
  '*.{js,jsx,ts,tsx,json,css,md}': chunked(
    'oxfmt --no-error-on-unmatched-pattern',
  ),
  '*.{js,jsx,ts,tsx}': [
    chunked('oxlint --fix --no-error-on-unmatched-pattern'),
    tests,
  ],
};
