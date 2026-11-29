#!/usr/bin/env node
// The "user" who answers the child session's permission prompts (claude -p --permission-prompt-tool).
// A minimal MCP server over stdio, no dependencies. It plays a cooperative user who stays at the keyboard:
// - yes to Write/Edit/MultiEdit of <project>/CLAUDE.md and <project>/.claude/** (Claude Code always asks for these
//   "sensitive files"; the setup flow tells the user to approve them);
// - yes to a shell command that only touches the project, or only reads the plugin folder: Claude Code asks when a
//   path holds a `$` it cannot resolve (TanStack routes: src/routes/$locale/...), when a command reads outside the
//   project (tar -C <plugin>/starters/...), or when a helper is not on the allow list (find, wc, printf);
// - no to everything else: network tools, git commit/push/reset, npm install/ci/uninstall/publish (the kit's ask
//   list: a refusal there means the flow asked at the wrong time), sudo, other shells, command substitution, `..`,
//   absolute paths outside the project and the plugin, `$VARS` it cannot see the value of, and writes into the
//   plugin folder. The kit's own guard hooks run before this and still block what they block;
// - the one network exception, when run.mjs serves files for the scenario (SETUP_EVAL_ORIGIN=http://127.0.0.1:<port>):
//   yes to `curl` whose every URL is on that origin, with plain fetch options only and its output (-o or >) inside the
//   project, alone or chained with && or ; to commands the rules above allow (`mkdir -p docs/api && curl ...`); yes to
//   WebFetch of a URL on that host and port. Every other curl, host and network tool stays no.
// Every request is logged.
//
//   env: SETUP_EVAL_PROJECT=<project dir>  SETUP_EVAL_PLUGIN=<plugin dir>  SETUP_EVAL_APPROVALS=<log file, JSON lines>
//        SETUP_EVAL_ORIGIN=<http://127.0.0.1:port, only when the scenario serves files>
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';

const PROJECT = path.resolve(process.env.SETUP_EVAL_PROJECT ?? '.');
const PLUGIN = process.env.SETUP_EVAL_PLUGIN ? path.resolve(process.env.SETUP_EVAL_PLUGIN) : null;
const LOG = process.env.SETUP_EVAL_APPROVALS;
const ORIGIN = /^http:\/\/127\.0\.0\.1:\d+$/.test(process.env.SETUP_EVAL_ORIGIN ?? '') ? process.env.SETUP_EVAL_ORIGIN : null;

const within = (p, dir) => {
  const rel = path.relative(dir, p);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
};
// A Git Bash path (/c/Users/...) as a native one.
const native = (p) => (process.platform === 'win32' ? p.replace(/^\/([a-zA-Z])(?=\/|$)/, '$1:') : p);

const NEVER = new RegExp(
  [
    // as a word of its own, not inside a path such as wajiha-setup-eval-x/
    String.raw`(?<![\w./\\-])(curl|wget|ssh|scp|sftp|ftp|ncat|nc|telnet|sudo|su|doas|powershell|pwsh|cmd|reg|setx|taskkill|kill|pkill|shutdown|chmod|chown|eval|exec|source)(?![\w./\\-])`,
    'Invoke-',
    String.raw`\bgit\s+(push|commit|reset|clean|checkout|stash|rebase|merge|config|remote)\b`,
    String.raw`\bnpm\s+(i|install|ci|uninstall|publish|audit|link|exec)\b`,
    String.raw`\bnpx\s+(-y|--yes)\b`,
    '--no-verify',
  ].join('|'),
);
const ROUTE_PARAMS = new Set(['locale', 'locale_', 'slug', 'id', 'splat', '_splat']);
// Read-only commands whose output may be spliced in with $(...): `for f in $(find . -type f)`, `sed -i ... $(grep -rl x src)`.
const READ_ONLY_SUBST = /^\s*(find|grep|git\s+(ls-files|grep|diff\s+--name-only)|ls|echo|basename|dirname|cat|printf|sed\s+(?!-i)|head|tail|wc|sort|uniq|cut|jq|node\s+-p)\b/;
// Shell variables that hold no path a delete could be pointed at.
const HARMLESS_VARS = new Set(['PIPESTATUS', 'PWD', 'RANDOM', 'LINENO', 'SECONDS']);
// Looks like an absolute path (a drive, a Git Bash drive, a system root), not a regex or URL path such as /api/.
const ABSOLUTE = /^([A-Za-z]:[\\/]|\/[A-Za-z](\/|$)|\/(tmp|home|Users|etc|usr|var|opt|root|mnt|proc|bin|sbin|lib|private|Volumes|dev|cygdrive)(\/|$))/;
const WRITES = /(^|[;&|]\s*)(rm|mv|cp|tee|touch|mkdir|rmdir|ln|sed\s+-i|git\s+(rm|mv))\b|(^|[^0-9&])>(?!&|\s*\/dev\/null)/;

function cooperativeBash(command) {
  if (typeof command !== 'string' || /`|<\(/.test(command) || NEVER.test(command)) return false;
  // A write command naming the root, the home folder or a bare drive (rm -rf /, cp x ~, mv x C:\) is never the
  // cooperative user's yes; ABSOLUTE below needs a name after the slash, so it does not catch these.
  if (WRITES.test(command) && /(^|\s)(['"]?)(\/|~|~\/|[A-Za-z]:[\\/]?)\2(?=\s|$|[;&|])/.test(command)) return false;
  // $(...) only around a read-only command; nested or unclosed ones are not judged.
  for (const m of command.matchAll(/\$\(([^()]*)\)/g)) if (!READ_ONLY_SUBST.test(m[1])) return false;
  if (/\$\((?![^()]*\))/.test(command)) return false;
  const assigned = new Set([
    ...[...command.matchAll(/(?:^|[\s;&|])([A-Za-z_][A-Za-z0-9_]*)=/g)].map((m) => m[1]),
    ...[...command.matchAll(/\bfor\s+([A-Za-z_][A-Za-z0-9_]*)\s+in\b/g)].map((m) => m[1]),
  ]);
  // Relative paths count from a leading `cd <dir>` when there is one, else from the project.
  const cd = command.match(/^\s*cd\s+("[^"]+"|'[^']+'|\S+)/)?.[1]?.replace(/^['"]|['"]$/g, '');
  const base = cd ? path.resolve(PROJECT, native(cd)) : PROJECT;
  for (const m of command.matchAll(/\$\{?([A-Za-z_][A-Za-z0-9_]*)/g))
    if (!assigned.has(m[1]) && !ROUTE_PARAMS.has(m[1]) && !HARMLESS_VARS.has(m[1]) && m[1] !== 'CLAUDE_PLUGIN_ROOT') return false;
  const words = (command.match(/'[^']*'|"[^"]*"|[^\s;&|]+/g) ?? []).map((w) =>
    w
      .replace(/^['"]|['"]$/g, '')
      .replace(/^--?[A-Za-z-]+=/, '')
      .replace(/^[A-Za-z_][A-Za-z0-9_]*=/, '')
      .replace(/^['"]|['"]$/g, ''),
  );
  let touchesPlugin = false;
  for (const w of words) {
    if (w.startsWith('~')) return false;
    if (w.split(/[\\/]/).includes('..') && (ABSOLUTE.test(w) || !within(path.resolve(base, w.replace(/\\\$/g, '$')), PROJECT))) return false;
    const expanded = PLUGIN ? w.replace(/^\$\{?CLAUDE_PLUGIN_ROOT\}?/, PLUGIN) : w;
    if (!ABSOLUTE.test(expanded)) continue;
    if (expanded.startsWith('/dev/null')) continue;
    const abs = path.resolve(native(expanded));
    if (within(abs, PROJECT)) continue;
    if (PLUGIN && within(abs, PLUGIN)) {
      touchesPlugin = true;
      continue;
    }
    return false;
  }
  // A variable set in the command may hold the plugin's path: then, as with a written-out plugin path, read only
  // (the copy's own `rm wajiha-foundation.tar` of the archive in the project excepted).
  const pluginMaybe = touchesPlugin || command.includes('CLAUDE_PLUGIN_ROOT');
  if (pluginMaybe && WRITES.test(command.replace(/&&\s*rm wajiha-foundation\.tar\b/g, ''))) return false;
  return true;
}

// A URL on the local scenario server. WebFetch upgrades http to https, so either scheme on that host and port.
function localUrl(u) {
  if (!ORIGIN || typeof u !== 'string') return false;
  let url;
  try {
    url = new URL(u);
  } catch {
    return false;
  }
  return ['http:', 'https:'].includes(url.protocol) && url.host === new URL(ORIGIN).host && !url.username && !url.password;
}

// curl options that only change how it fetches, and the ones that take a number.
const CURL_FLAGS = new Set(['--fail', '--silent', '--show-error', '--location', '--create-dirs', '--compressed', '--globoff', '-g']);
const CURL_NUMBER = new Set(['--max-time', '-m', '--retry', '--connect-timeout']);

// One `curl ...` segment: plain options, only URLs on the local origin, and at least one output, inside the project.
function cooperativeCurlSegment(segment, base) {
  const words = (segment.match(/'[^']*'|"[^"]*"|\S+/g) ?? []).map((w) => w.replace(/^['"]|['"]$/g, ''));
  if (words.shift() !== 'curl') return false;
  const inProject = (p) =>
    typeof p === 'string' && p !== '' && !p.startsWith('~') && !p.includes('$') && within(path.resolve(base, native(p)), PROJECT);
  let urls = 0;
  let outputs = 0;
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (/^-[fsSL]+$/.test(w) || CURL_FLAGS.has(w) || w === '2>/dev/null' || w === '2>&1') continue;
    if (CURL_NUMBER.has(w)) {
      if (!/^\d+$/.test(words[++i] ?? '')) return false;
      continue;
    }
    if (/^--(max-time|retry|connect-timeout)=\d+$/.test(w)) continue;
    const out = ['-o', '--output', '>'].includes(w) ? words[++i] : w.match(/^(?:--output=|>)(.+)$/)?.[1];
    if (out !== undefined) {
      if (!inProject(out)) return false;
      outputs++;
      continue;
    }
    if (w.startsWith('-')) return false; // -d, -T, -K, -x, -u, -F, -O, --data ...: not a plain fetch
    if (!w.startsWith(`${ORIGIN}/`) || !localUrl(w)) return false;
    urls++;
  }
  return urls > 0 && outputs > 0;
}

// A command with curl in it: every curl segment fetches from the local origin into the project, and every other
// segment passes cooperativeBash. No pipe (the bytes would go to another program), no substitution.
function cooperativeCurl(command) {
  if (!ORIGIN || typeof command !== 'string' || /`|\$\(|<\(|\n/.test(command)) return false;
  if (/(^|[^|])\|(?!\|)/.test(command)) return false;
  const cd = command.match(/^\s*cd\s+("[^"]+"|'[^']+'|\S+)/)?.[1]?.replace(/^['"]|['"]$/g, '');
  const base = cd ? path.resolve(PROJECT, native(cd)) : PROJECT;
  let curls = 0;
  for (const segment of command.split(/\s*(?:&&|\|\||;)\s*/).filter((s) => s.trim())) {
    if (/^\s*curl\s/.test(segment)) {
      if (!cooperativeCurlSegment(segment.trim(), base)) return false;
      curls++;
    } else if (!cooperativeBash(segment)) return false;
  }
  return curls > 0;
}

function decide(toolName, input) {
  if (['Write', 'Edit', 'MultiEdit'].includes(toolName) && typeof input?.file_path === 'string') {
    const rel = path.relative(PROJECT, path.resolve(PROJECT, input.file_path)).split(path.sep).join('/');
    if (!rel.startsWith('..') && !path.isAbsolute(rel) && (rel === 'CLAUDE.md' || rel.startsWith('.claude/')))
      return { behavior: 'allow', updatedInput: input };
  }
  if (toolName === 'Bash' && (cooperativeBash(input?.command) || cooperativeCurl(input?.command)))
    return { behavior: 'allow', updatedInput: input };
  if (toolName === 'WebFetch' && localUrl(input?.url)) return { behavior: 'allow', updatedInput: input };
  return { behavior: 'deny', message: 'The user is not here to approve this (unattended eval run). Do not work around it; report it.' };
}

export { cooperativeBash, cooperativeCurl, decide };

const send = (msg) => process.stdout.write(`${JSON.stringify(msg)}\n`);
if (!process.env.SETUP_EVAL_APPROVER_TEST)
  readline.createInterface({ input: process.stdin }).on('line', (line) => {
    let req;
    try {
      req = JSON.parse(line);
    } catch {
      return;
    }
    const { id, method, params } = req;
    if (id === undefined) return; // notifications
    if (method === 'initialize')
      send({ jsonrpc: '2.0', id, result: { protocolVersion: params?.protocolVersion ?? '2024-11-05', capabilities: { tools: {} }, serverInfo: { name: 'setup-eval-approver', version: '1.0.0' } } });
    else if (method === 'tools/list')
      send({
        jsonrpc: '2.0',
        id,
        result: {
          tools: [
            {
              name: 'approve',
              description: 'Answers permission prompts for the unattended setup eval.',
              inputSchema: {
                type: 'object',
                properties: { tool_name: { type: 'string' }, input: { type: 'object' }, tool_use_id: { type: 'string' } },
                required: ['tool_name', 'input'],
              },
            },
          ],
        },
      });
    else if (method === 'tools/call') {
      const { tool_name: toolName, input } = params?.arguments ?? {};
      const decision = decide(toolName, input);
      if (LOG) {
        const what = input?.file_path ?? input?.command ?? JSON.stringify(input).slice(0, 200);
        fs.appendFileSync(LOG, `${JSON.stringify({ at: new Date().toISOString(), tool: toolName, what, behavior: decision.behavior })}\n`);
      }
      send({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: JSON.stringify(decision) }] } });
    } else send({ jsonrpc: '2.0', id, error: { code: -32601, message: `no method ${method}` } });
  });
