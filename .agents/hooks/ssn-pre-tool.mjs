#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SolidStateNetwork

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadDevProfile, matchesAny } from '../lib/ssn-fs.mjs';
import { evaluatePentestPreTool } from '../lib/ssn-roe.mjs';
import {
  formatPreToolResponse, isHookActive, normalizeHookInput,
  readBoundedStdin, resolveHookRuntime, resolveWorkspaceRoot, writeAndExit,
} from './ssn-hook-protocol.mjs';

const PROTECTED_CONFIG_NAMES = new Set([
  '.eslintrc', '.eslintignore', '.prettierrc', '.prettierignore', 'biome.json', 'biome.jsonc', '.biome.json',
  '.biome.jsonc', 'ruff.toml', '.ruff.toml', '.shellcheckrc', '.stylelintrc', '.stylelintignore', '.markdownlintrc', '.markdownlintignore',
]);
const PROTECTED_CONFIG_PATTERNS = [
  /^(?:eslint|prettier|stylelint|commitlint|oxlint)\.config(?:\.[a-z0-9_-]+)*\.(?:js|mjs|cjs|ts|mts|cts)$/i,
  /^\.(?:eslintrc|prettierrc|stylelintrc|markdownlint|markdownlintrc|markdownlint-cli2)(?:\.[a-z0-9_-]+)*\.(?:js|mjs|cjs|ts|mts|cts|json|jsonc|json5|yml|yaml|toml)$/i,
];
const COMMIT_VAL_OPTS = new Set(['-m', '--message', '-F', '--file', '-C', '--reuse-message', '-c', '--reedit-message', '--author', '--date', '--template', '-t', '--fixup', '--squash', '--trailer', '--pathspec-from-file']);
const PUSH_VAL_OPTS = new Set(['-o', '--push-option', '--repo', '--receive-pack', '--exec']);
const GIT_GLOBAL_VAL_OPTS = new Set(['-C', '-c', '--git-dir', '--work-tree', '--namespace', '--config-env']);
const isProtectedLinterConfig = (p) => PROTECTED_CONFIG_NAMES.has(path.basename(p).toLowerCase()) || PROTECTED_CONFIG_PATTERNS.some((re) => re.test(path.basename(p)));

function pathExistsOrFailClosed(fullPath) {
  try { fs.lstatSync(fullPath); return true; }
  catch (err) {
    if (!err || err.code !== 'ENOENT') return true;
    const baseLow = path.basename(fullPath).toLowerCase();
    try { return fs.readdirSync(path.dirname(fullPath)).some((n) => n.toLowerCase() === baseLow); }
    catch { return false; }
  }
}

export function splitShellCommands(command) {
  const segments = [];
  let tokens = [];
  let cur = '';
  let quote = '';
  let started = false;
  const pushTok = () => { if (started) { tokens.push(cur); cur = ''; started = false; } };
  const pushSeg = () => { pushTok(); if (tokens.length) { segments.push(tokens); tokens = []; } };
  for (let i = 0; i < command.length; i++) {
    const ch = command[i];
    if (quote === "'") { if (ch === "'") quote = ''; else cur += ch; continue; }
    if (quote === '"') {
      if (ch === '\\' && i + 1 < command.length && '"\\$`'.includes(command[i + 1])) cur += command[++i];
      else if (ch === '"') quote = ''; else cur += ch;
      continue;
    }
    if (ch === '\\' && i + 1 < command.length) { cur += command[++i]; started = true; continue; }
    if (ch === "'" || ch === '"') { quote = ch; started = true; continue; }
    if (ch === '#' && !started) { while (i < command.length && command[i] !== '\n') i++; pushSeg(); continue; }
    if (ch === ';' || ch === '\n') { pushSeg(); continue; }
    if ((ch === '&' || ch === '|') && (command[i + 1] === ch || ch === '|')) { if (command[i + 1] === ch) i++; pushSeg(); continue; }
    if (/\s/.test(ch)) { pushTok(); continue; }
    cur += ch; started = true;
  }
  pushSeg();
  return segments;
}

function unwrapCommandTokens(raw) {
  let i = 0;
  while (i < raw.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(raw[i])) i++;
  for (; i < raw.length; ) {
    const head = path.posix.basename(raw[i].replace(/\\/g, '/')).toLowerCase();
    if (head === 'command' || head === 'nohup') { i++; }
    else if (head === 'env') { i++; while (i < raw.length && (raw[i].startsWith('-') || /^[A-Za-z_][A-Za-z0-9_]*=/.test(raw[i]))) i++; }
    else if (head === 'sudo') { i++; while (i < raw.length && raw[i].startsWith('-')) { if (['-u', '-g', '-C', '-D', '-R', '-T'].includes(raw[i])) i++; i++; } }
    else break;
  }
  return raw.slice(i);
}

const isMainRef = (ref) => /^(?:refs\/heads\/)?(?:main|master)$/i.test(String(ref || '').replace(/^\+/, '').split(':').pop());

function checkGitTokens(args) {
  let i = 0;
  while (i < args.length && args[i].startsWith('-')) {
    const tok = args[i];
    if (tok === '--') return null;
    if (tok === '-c' || tok.startsWith('-c')) {
      const key = (tok === '-c' ? String(args[++i] || '') : tok.slice(2)).split('=')[0].trim().toLowerCase();
      if (key === 'core.hookspath' || key === 'include.path' || /^includeif\..*\.path$/.test(key)) return 'Overriding Git hooks configuration (core.hooksPath / include.path) is blocked.';
      i++; continue;
    }
    i += GIT_GLOBAL_VAL_OPTS.has(tok) ? 2 : 1;
  }
  const sub = String(args[i] || '').toLowerCase();
  const rest = args.slice(i + 1);
  const preDash = rest.slice(0, rest.indexOf('--') >= 0 ? rest.indexOf('--') : rest.length);
  if (sub === 'commit') {
    for (let j = 0; j < preDash.length; j++) {
      const t = preDash[j];
      if (t === '--no-verify') return 'Bypassing Git commit hooks (--no-verify) is blocked.';
      if (COMMIT_VAL_OPTS.has(t)) { j++; continue; }
      if (/^-[A-Za-z]+$/.test(t)) {
        for (let k = 1; k < t.length; k++) {
          if (t[k] === 'n') return 'Bypassing Git commit hooks (-n / --no-verify) is blocked.';
          if ('mFCctuS'.includes(t[k])) { if (k === t.length - 1 && 'mFCct'.includes(t[k])) j++; break; }
        }
      }
    }
  } else if (sub === 'push' || sub === 'merge' || sub === 'rebase' || sub === 'am') {
    let hasForce = false;
    let hasLease = false;
    const pos = [];
    for (let j = 0; j < rest.length; j++) {
      const t = rest[j];
      if (t === '--') { pos.push(...rest.slice(j + 1)); break; }
      if (t === '--no-verify') return `Bypassing Git ${sub} hooks (--no-verify) is blocked.`;
      if (sub === 'push' && PUSH_VAL_OPTS.has(t)) { j++; continue; }
      if (t === '--force' || (t.startsWith('-') && !t.startsWith('--') && t.includes('f'))) hasForce = true;
      else if (t.startsWith('--force-with-lease')) hasLease = true;
      else if (!t.startsWith('-')) pos.push(t);
    }
    const refs = pos.slice(1);
    if (sub === 'push' && (refs.some((r) => r.startsWith('+') && isMainRef(r)) || ((hasForce || hasLease) && refs.some(isMainRef)) || (hasForce && !refs.length))) {
      return 'Force-pushing to main/master (or unbounded git push --force) is blocked.';
    }
  } else if (sub === 'reset' && preDash.includes('--hard')) {
    return 'Destructive git reset --hard is blocked.';
  } else if (sub === 'clean' && !preDash.some((t) => t === '--dry-run' || (/^-[A-Za-z]+$/.test(t) && t.includes('n'))) && preDash.some((t) => t === '--force' || (/^-[A-Za-z]+$/.test(t) && t.includes('f')))) {
    return 'Destructive git clean -f/-fd is blocked.';
  }
  return null;
}

function checkRmTokens(args, root) {
  let rec = false;
  let endOpts = false;
  const targets = [];
  for (const t of args) {
    if (!endOpts && t === '--') { endOpts = true; continue; }
    if (!endOpts && t.startsWith('-') && t.length > 1) { if (t === '--recursive' || (!t.startsWith('--') && /[rR]/.test(t))) rec = true; continue; }
    targets.push(t);
  }
  if (!rec) return null;
  const home = path.resolve(os.homedir());
  const normRoot = path.resolve(root);
  for (const raw of targets) {
    const clean = raw.trim().replace(/\/+$/, '') || '/';
    if (['/', '/*', '~', '~/*', '$HOME', '${HOME}', '$HOME/*', '${HOME}/*', '.', '..'].includes(clean)) return `Destructive recursive delete target "${raw}" is blocked.`;
    const res = path.resolve(normRoot, raw);
    if (res === path.parse(res).root || res === home || res === normRoot) return `Destructive recursive delete of protected root "${raw}" is blocked.`;
  }
  return null;
}

function inspectShellCommand(command, root, depth = 0) {
  if (!command || depth > 2) return null;
  for (const seg of splitShellCommands(command)) {
    const tokens = unwrapCommandTokens(seg);
    if (!tokens.length) continue;
    const bin = path.posix.basename(tokens[0].replace(/\\/g, '/')).toLowerCase().replace(/\.exe$/, '');
    const args = tokens.slice(1);
    if ((bin === 'sh' || bin === 'bash' || bin === 'zsh') && args.includes('-c')) {
      const r = inspectShellCommand(String(args[args.indexOf('-c') + 1] || ''), root, depth + 1);
      if (r) return r;
    }
    const r = bin === 'git' ? checkGitTokens(args) : bin === 'rm' ? checkRmTokens(args, root) : null;
    if (r) return r;
  }
  return null;
}

const allow = () => ({ decision: 'allow', action: 'allow' });
const deny = (hookId, reason) => ({ decision: 'deny', action: 'deny', hookId, reason });

export function evaluatePreTool(rawEvent, options = {}) {
  const profile = options.profile || 'standard';
  const mode = options.mode || 'dev';
  const disabledHooks = options.disabledHooks || new Set();
  if (profile === 'off') return allow();
  const ev = normalizeHookInput(rawEvent, options.harness || 'claude');
  const root = options.root ? path.resolve(options.root) : ev.cwd;

  if (mode === 'research' && (ev.kind === 'write' || ev.kind === 'edit') && isHookActive('pre:research-readonly', { profile, disabledHooks })) {
    return deny('pre:research-readonly', 'File modifications are blocked while SSN_MODE=research is active.');
  }
  if ((ev.kind === 'write' || ev.kind === 'edit') && isHookActive('pre:config-protection', { profile, allowedProfiles: ['standard', 'strict'], disabledHooks })) {
    const highRisk = profile === 'strict' ? (options.highRisk ?? loadDevProfile(root)?.highRisk ?? []) : [];
    for (const target of ev.targetPaths) {
      const full = path.resolve(root, target);
      const rel = path.relative(root, full).replace(/\\/g, '/');
      if (isProtectedLinterConfig(full) && pathExistsOrFailClosed(full)) return deny('pre:config-protection', `Modifying existing linter/formatter configuration (${path.basename(full)}) is blocked.`);
      if (highRisk.length && !rel.startsWith('..') && matchesAny(rel, highRisk) && pathExistsOrFailClosed(full)) return deny('pre:config-protection', `Modifying high-risk governance file (${rel}) is blocked under strict hook profile.`);
    }
  }
  if (isHookActive('pre:roe-guard', { profile, disabledHooks })) {
    const roeDeny = evaluatePentestPreTool(ev, root, { role: options.role, now: options.now });
    if (roeDeny) return roeDeny;
  }
  if (ev.kind === 'shell' && isHookActive('pre:shell-guard', { profile, disabledHooks })) {
    const reason = inspectShellCommand(ev.command, root);
    if (reason) return deny('pre:shell-guard', reason);
  }
  return allow();
}

async function runCli() {
  const runtime = resolveHookRuntime();
  if (runtime.profile === 'off') { writeAndExit(formatPreToolResponse(allow(), runtime.harness)); return; }
  const stdin = await readBoundedStdin();
  if (stdin.truncated || stdin.timedOut) { writeAndExit(formatPreToolResponse(deny('pre:stdin', 'Hook stdin truncated or timed out; failing closed.'), runtime.harness)); return; }
  let parsed = {};
  if (stdin.raw.trim()) {
    try { parsed = JSON.parse(stdin.raw); } catch { writeAndExit(formatPreToolResponse(deny('pre:stdin', 'Malformed PreToolUse JSON input; failing closed.'), runtime.harness)); return; }
  }
  writeAndExit(formatPreToolResponse(evaluatePreTool(parsed, { ...runtime, root: resolveWorkspaceRoot(parsed?.cwd || parsed?.workspacePaths?.[0]) }), runtime.harness));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCli().catch((err) => writeAndExit(formatPreToolResponse(deny('pre:error', `PreToolUse error: ${err.message}`), resolveHookRuntime().harness)));
}
