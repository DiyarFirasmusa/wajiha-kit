#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const PLUGIN = join(ROOT, 'plugins', 'wajiha-kit');
const Z = 1.96;

export const USAGE = `A/B of hooks: the same eval cases, once per arm, each arm a copy of the plugin with some hooks removed.

  node scripts/ab/ab-eval.mjs --experiment scripts/ab/reminders.json --runs <n>
      prints the plan only. No API call, no cost.

  node scripts/ab/ab-eval.mjs --experiment <file> --runs <n> --execute --max-cost-usd <usd> [--out <dir>]
      runs it. Costs money. The ceiling is split evenly between the arms.

  Optional: --model <id>  --cases <glob>  --trust-plugin  --scaffold  --allow-tools <list,of,tools>
  CLAUDE_BIN points at another claude executable (a .mjs file is run with node).`;

export function parseArgs(argv) {
  const options = { execute: false, trustPlugin: false, scaffold: false };
  const flags = { '--execute': 'execute', '--trust-plugin': 'trustPlugin', '--scaffold': 'scaffold' };
  const values = {
    '--experiment': 'experiment',
    '--runs': 'runs',
    '--max-cost-usd': 'maxCost',
    '--out': 'out',
    '--model': 'model',
    '--cases': 'cases',
    '--allow-tools': 'allowTools',
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (flags[arg]) options[flags[arg]] = true;
    else if (values[arg] && argv[i + 1] !== undefined) {
      options[values[arg]] = argv[i + 1];
      i += 1;
    } else throw new Error(`unknown or incomplete argument: ${arg}`);
  }
  if (!options.experiment) throw new Error('--experiment is required');
  options.runs = Number(options.runs);
  if (!Number.isInteger(options.runs) || options.runs < 1 || options.runs > 100) {
    throw new Error('--runs is required: a whole number from 1 to 100');
  }
  if (options.maxCost !== undefined) {
    options.maxCost = Number(options.maxCost);
    if (!(options.maxCost > 0)) throw new Error('--max-cost-usd must be a positive number');
  }
  if (options.execute && options.maxCost === undefined) throw new Error('--execute needs --max-cost-usd');
  return options;
}

export function loadExperiment(file) {
  const experiment = JSON.parse(readFileSync(file, 'utf8'));
  const arms = Object.entries(experiment.arms ?? {});
  if (typeof experiment.cases !== 'string' || experiment.cases === '') throw new Error('experiment: "cases" is a glob');
  if (arms.length !== 2) throw new Error('experiment: exactly two arms');
  for (const [name, arm] of arms) {
    if (!/^[a-z0-9-]+$/.test(name)) throw new Error(`experiment: bad arm name ${name}`);
    if (!Array.isArray(arm.removeHooks)) throw new Error(`experiment: arm ${name} needs "removeHooks" (may be empty)`);
  }
  return experiment;
}

export function stripHooks(config, scripts) {
  const found = new Set();
  const hooks = {};
  for (const [event, groups] of Object.entries(config.hooks)) {
    const kept = [];
    for (const group of groups) {
      const remaining = group.hooks.filter((hook) => {
        const match = scripts.find((script) => String(hook.command).includes(`/scripts/${script}`));
        if (match) found.add(match);
        return !match;
      });
      if (remaining.length > 0) kept.push({ ...group, hooks: remaining });
    }
    if (kept.length > 0) hooks[event] = kept;
  }
  const missing = scripts.filter((script) => !found.has(script));
  if (missing.length > 0) throw new Error(`no hook in hooks.json runs: ${missing.join(', ')}`);
  return { ...config, hooks };
}

export function wilson(passed, total) {
  if (total === 0) return null;
  const p = passed / total;
  const scale = 1 + (Z * Z) / total;
  const centre = (p + (Z * Z) / (2 * total)) / scale;
  const half = (Z * Math.sqrt((p * (1 - p)) / total + (Z * Z) / (4 * total * total))) / scale;
  return { rate: p, low: Math.max(0, centre - half), high: Math.min(1, centre + half) };
}

export function difference(a, b) {
  if (!a || !b) return null;
  const delta = a.rate - b.rate;
  return {
    delta,
    low: delta - Math.sqrt((a.rate - a.low) ** 2 + (b.high - b.rate) ** 2),
    high: delta + Math.sqrt((a.high - a.rate) ** 2 + (b.rate - b.low) ** 2),
  };
}

export function summarise(result) {
  const summary = { passed: 0, graded: 0, errored: 0, costUsd: 0, partial: result.partial === true, partialReason: result.partialReason ?? null };
  for (const evalCase of result.cases ?? []) {
    for (const run of evalCase.arms?.with ?? []) {
      summary.costUsd += (run.costUsd ?? 0) + (run.judgeCostUsd ?? 0);
      if (run.error) summary.errored += 1;
      else {
        summary.graded += 1;
        if (run.passed) summary.passed += 1;
      }
    }
  }
  summary.interval = wilson(summary.passed, summary.graded);
  return summary;
}

function globToRegExp(glob) {
  return new RegExp(`^${glob.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.')}$`);
}

export function matchCases(evalsDir, glob) {
  const pattern = globToRegExp(glob);
  const names = [];
  for (const group of readdirSync(evalsDir, { withFileTypes: true })) {
    if (!group.isDirectory() || group.name === 'results') continue;
    for (const entry of readdirSync(join(evalsDir, group.name), { withFileTypes: true })) {
      if (entry.isDirectory() && pattern.test(entry.name)) names.push(entry.name);
    }
  }
  return names.sort();
}

export function evalArgs({ pluginDir, cases, runs, maxCost, json, outputDir, options }) {
  const args = ['plugin', 'eval', pluginDir, '--case', cases, '--runs', String(runs), '--ablation', 'none'];
  args.push('--threshold', '0', '--no-publish', '--max-cost-usd', String(maxCost), '--json', json, '--output-dir', outputDir);
  if (options.model) args.push('--model', options.model);
  if (options.trustPlugin) args.push('--trust-plugin');
  if (options.scaffold) args.push('--scaffold');
  if (options.allowTools) args.push('--allow-tools', ...options.allowTools.split(','));
  return args;
}

function buildArm(workDir, name, removeHooks) {
  const target = join(workDir, name, 'wajiha-kit');
  cpSync(PLUGIN, target, {
    recursive: true,
    filter: (source) => !['starters', 'node_modules', 'results'].includes(basename(source)),
  });
  const hooksFile = join(target, 'hooks', 'hooks.json');
  const config = JSON.parse(readFileSync(hooksFile, 'utf8'));
  writeFileSync(hooksFile, `${JSON.stringify(stripHooks(config, removeHooks), null, 2)}\n`);
  return target;
}

function runClaude(args) {
  const bin = process.env.CLAUDE_BIN || 'claude';
  const script = bin.endsWith('.mjs') || bin.endsWith('.js');
  return spawnSync(script ? process.execPath : bin, script ? [bin, ...args] : args, { stdio: 'inherit' });
}

const percent = (value) => `${(value * 100).toFixed(1)}%`;

export function report(rows) {
  const lines = ['| arm | passed | pass rate (95% Wilson) | errored | cost USD |', '|---|---|---|---|---|'];
  for (const { name, summary } of rows) {
    const rate = summary.interval
      ? `${percent(summary.interval.rate)} (${percent(summary.interval.low)} to ${percent(summary.interval.high)})`
      : 'nothing graded';
    lines.push(`| ${name} | ${summary.passed}/${summary.graded} | ${rate} | ${summary.errored} | ${summary.costUsd.toFixed(4)} |`);
  }
  const [a, b] = rows;
  const gap = difference(a.summary.interval, b.summary.interval);
  lines.push('');
  if (!gap) lines.push('No comparison: an arm has no graded run.');
  else {
    lines.push(`${a.name} minus ${b.name}: ${percent(gap.delta)} (95% interval ${percent(gap.low)} to ${percent(gap.high)}).`);
    if (gap.low <= 0 && gap.high >= 0) lines.push('The interval includes zero: this run does not show a difference.');
  }
  if (rows.some((row) => row.summary.partial || row.summary.errored > 0)) {
    lines.push('Warning: at least one arm is partial or has errored runs. Do not decide anything from it.');
  }
  return lines.join('\n');
}

export function main(argv) {
  const options = parseArgs(argv);
  const experiment = loadExperiment(options.experiment);
  const cases = options.cases ?? experiment.cases;
  const names = matchCases(join(PLUGIN, 'evals'), cases);
  if (names.length === 0) throw new Error(`no eval case matches ${cases}`);
  const hooks = JSON.parse(readFileSync(join(PLUGIN, 'hooks', 'hooks.json'), 'utf8'));
  const arms = Object.entries(experiment.arms);
  for (const [, arm] of arms) stripHooks(hooks, arm.removeHooks);

  console.log(`Cases (${names.length}): ${names.join(', ')}`);
  for (const [name, arm] of arms) console.log(`Arm ${name}: removes ${arm.removeHooks.join(', ') || 'nothing'}`);
  console.log(`Agent runs: ${names.length} cases x ${options.runs} runs x ${arms.length} arms = ${names.length * options.runs * arms.length} (llm graders add judge calls).`);
  if (names.length * options.runs < 30) console.log('Under 30 graded runs per arm: treat the result as a smoke test, not a measurement.');
  if (!options.execute) {
    console.log('Plan only: nothing ran and nothing was spent. Add --execute --max-cost-usd <usd> to run it.');
    return 0;
  }

  const outDir = resolve(options.out ?? join(PLUGIN, 'evals', 'results', 'ab'));
  mkdirSync(outDir, { recursive: true });
  const workDir = mkdtempSync(join(tmpdir(), 'kit-ab-'));
  const rows = [];
  try {
    for (const [name, arm] of arms) {
      const pluginDir = buildArm(workDir, name, arm.removeHooks);
      const json = join(outDir, `${name}.json`);
      rmSync(json, { force: true });
      runClaude(evalArgs({ pluginDir, cases, runs: options.runs, maxCost: options.maxCost / arms.length, json, outputDir: join(outDir, name), options }));
      if (!existsSync(json)) throw new Error(`arm ${name} wrote no result file`);
      rows.push({ name, summary: summarise(JSON.parse(readFileSync(json, 'utf8'))) });
    }
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
  const text = report(rows);
  writeFileSync(join(outDir, 'report.md'), `${text}\n`);
  console.log(`\n${text}`);
  return rows.every((row) => row.summary.graded > 0 && row.summary.errored === 0 && !row.summary.partial) ? 0 : 2;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    console.error(`ab-eval: ${error.message}\n\n${USAGE}`);
    process.exitCode = 64;
  }
}
