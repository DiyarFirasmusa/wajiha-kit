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

export default {
  '*.{js,jsx,ts,tsx,json,css,md}': chunked(
    'oxfmt --no-error-on-unmatched-pattern',
  ),
  '*.{js,jsx,ts,tsx}': [
    chunked('oxlint --fix --no-error-on-unmatched-pattern'),
    chunked('vitest related --run --passWithNoTests'),
  ],
};
