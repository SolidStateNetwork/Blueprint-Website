#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SolidStateNetwork

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';
import { findBrowser } from './.agents/lib/ssn-cdp.mjs';
import { copyDirSync, runGit } from './.agents/lib/ssn-fs.mjs';
import { SUPPORTED_HARNESSES, compileHarnesses, projectClaudeSkillMarkdown } from './.agents/lib/ssn-harness-compiler.mjs';
import { checkManagedDrift, cleanManagedFiles, readInstallState } from './.agents/lib/ssn-install-state.mjs';
import { parseJsonNoDuplicates } from './.agents/lib/ssn-parsers.mjs';
import { detectProjectStack } from './.agents/lib/ssn-project-detect.mjs';
import { SUPPORTED_ROLES, applyRoles, normalizeRoles } from './.agents/lib/ssn-roles.mjs';
import { BUNDLED_SKILLS } from './verify-governance.mjs';

export { BUNDLED_SKILLS };

const JSON_CONFIGS = ['.mcp.json', '.vscode/mcp.json', '.cursor/mcp.json', 'opencode.json', '.agents/hooks.json'];
const ENV_TEMPLATE = '# Local environment secrets (never commit .env)\nNODE_ENV=development\n';

const USAGE = `Usage: node init-project.mjs [options]

Options:
  --role <${SUPPORTED_ROLES.join('|')}>   Activate role contracts and packs (comma-separated; default: developer)
  --stack <auto|none|ts,py,go,rs>           Select path-scoped stack packs to project (default: auto)
  --harnesses <all|csv>                     Target harnesses (${SUPPORTED_HARNESSES.join(',')}; default: all)
  --doctor                                  Check Node >=22, node:sqlite, Git, gh, browser, JSON configs, roles, and drift
  --repair                                  Restore drifted or missing managed harness files (--force)
  --clean                                   Remove generated harness projections and per-agent mirrors
  --force                                   Overwrite user-modified managed files during init, repair, or clean
  --skip-tools                              Offline no-op compatibility flag (init is 100% offline by default)
  --json                                    Print machine-readable JSON summary
  --help, -h                                Show this help message`;

function runCommandQuiet(bin, args, cwd) {
  try {
    const stdout = execFileSync(bin, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    return { ok: true, stdout: stdout.trim() };
  } catch (err) {
    return { ok: false, stdout: '', error: err.message };
  }
}

export function mirrorSkillsForClaude(root = process.cwd()) {
  const agentsSkillsDir = path.join(root, '.agents', 'skills');
  const claudeSkillsDir = path.join(root, '.claude', 'skills');
  fs.mkdirSync(claudeSkillsDir, { recursive: true });

  const candidates = new Set(BUNDLED_SKILLS);
  if (fs.existsSync(agentsSkillsDir)) {
    for (const entry of fs.readdirSync(agentsSkillsDir, { withFileTypes: true })) {
      if (entry.isDirectory() && !entry.name.startsWith('.')) candidates.add(entry.name);
    }
  }

  let mirrored = 0;
  for (const skill of candidates) {
    const src = path.join(agentsSkillsDir, skill);
    if (!fs.existsSync(src)) continue;
    const dst = path.join(claudeSkillsDir, skill);
    copyDirSync(src, dst);
    const dstMd = path.join(dst, 'SKILL.md');
    if (fs.existsSync(dstMd)) {
      fs.writeFileSync(dstMd, projectClaudeSkillMarkdown(fs.readFileSync(dstMd, 'utf8')), 'utf8');
    }
    mirrored++;
  }
  return mirrored;
}

export function cleanGenerated(root = process.cwd(), { force = false } = {}) {
  const projectRoot = path.resolve(root);
  const removed = cleanManagedFiles(projectRoot, { force });
  for (const mirrorRel of ['.claude/skills', '.cursor/skills']) {
    const full = path.join(projectRoot, ...mirrorRel.split('/'));
    if (fs.existsSync(full)) {
      fs.rmSync(full, { recursive: true, force: true });
      removed.push(mirrorRel);
    }
  }
  const claudeRoot = path.join(projectRoot, '.claude');
  try {
    if (fs.existsSync(claudeRoot) && fs.readdirSync(claudeRoot).length === 0) fs.rmdirSync(claudeRoot);
  } catch { /* keep non-empty .claude */ }
  return removed;
}

export const cleanProvisionedSkills = cleanGenerated;

function installPreCommitHook(root) {
  const hooksRes = runGit(root, ['rev-parse', '--git-path', 'hooks']);
  if (!hooksRes.ok || !hooksRes.stdout.trim()) return false;
  const hooksDir = path.resolve(root, hooksRes.stdout.trim());
  fs.mkdirSync(hooksDir, { recursive: true });
  const preCommitPath = path.join(hooksDir, 'pre-commit');
  if (!fs.existsSync(preCommitPath)) {
    fs.writeFileSync(preCommitPath, '#!/bin/sh\nnode verify-governance.mjs\n', { encoding: 'utf8', mode: 0o755 });
  } else {
    const existing = fs.readFileSync(preCommitPath, 'utf8');
    if (!/\bverify-governance\.mjs\b/.test(existing)) {
      const sep = existing.endsWith('\n') || existing.length === 0 ? '' : '\n';
      fs.writeFileSync(preCommitPath, `${existing}${sep}node verify-governance.mjs\n`, 'utf8');
    }
  }
  try { fs.chmodSync(preCommitPath, 0o755); } catch { /* chmod is a no-op on Windows NTFS */ }
  return true;
}

function ensureEnvFiles(root) {
  const created = [];
  for (const name of ['.env.example', '.env']) {
    const target = path.join(root, name);
    if (!fs.existsSync(target)) { fs.writeFileSync(target, ENV_TEMPLATE, 'utf8'); created.push(name); }
  }
  return created;
}

function checkBuiltinSqlite() {
  try { const db = new DatabaseSync(':memory:'); db.exec('SELECT 1'); db.close(); return true; }
  catch { return false; }
}

export function runDoctor(root = process.cwd()) {
  const projectRoot = path.resolve(root);
  const nodeMajor = Number(process.versions.node.split('.')[0]);
  const sqlite = checkBuiltinSqlite();
  const git = runCommandQuiet('git', ['--version'], projectRoot);
  const gh = runCommandQuiet('gh', ['--version'], projectRoot);
  const browserPath = findBrowser();

  const invalidJson = [];
  for (const rel of JSON_CONFIGS) {
    const full = path.join(projectRoot, rel);
    if (!fs.existsSync(full)) { invalidJson.push(`${rel} (missing)`); continue; }
    try { parseJsonNoDuplicates(fs.readFileSync(full, 'utf8'), rel); } catch (err) { invalidJson.push(err.message); }
  }

  const claudeDir = path.join(projectRoot, '.claude', 'skills');
  const claudeParity = fs.existsSync(claudeDir) && BUNDLED_SKILLS.every((s) => fs.existsSync(path.join(claudeDir, s, 'SKILL.md')));
  const drift = checkManagedDrift(projectRoot);
  const state = readInstallState(projectRoot);

  return {
    ok: nodeMajor >= 22 && sqlite && git.ok && invalidJson.length === 0 && drift.ok,
    nodeVersion: process.versions.node,
    sqlite,
    git: git.ok ? git.stdout : 'missing',
    gh: gh.ok ? gh.stdout.split(/\r?\n/)[0] : 'not installed',
    browser: browserPath || 'not detected',
    invalidJson,
    claudeParity,
    activeRoles: state?.roles || ['developer'],
    drift,
    detectedStack: detectProjectStack(projectRoot),
  };
}

export function runInit(opts = {}) {
  const root = path.resolve(opts.root || process.cwd());
  if (opts.clean) return { mode: 'clean', removed: cleanGenerated(root, { force: Boolean(opts.force) }) };
  if (opts.doctor) return { mode: 'doctor', report: runDoctor(root) };
  if (opts.repair) {
    const prev = readInstallState(root);
    const roles = opts.role ? normalizeRoles(opts.role) : normalizeRoles(prev?.roles || ['developer']);
    const roleResult = applyRoles(root, roles, { force: false });
    const compiled = compileHarnesses(root, {
      harnesses: opts.harnesses || prev?.harnesses || SUPPORTED_HARNESSES,
      stacks: opts.stack || (prev?.stacks?.length ? prev.stacks : 'auto'),
      roles,
      force: true,
    });
    const mirrored = mirrorSkillsForClaude(root);
    return { mode: 'repair', roleResult, compiled, mirrored };
  }

  const roles = normalizeRoles(opts.role || 'developer');
  const createdEnv = ensureEnvFiles(root);
  const hookInstalled = installPreCommitHook(root);
  const roleResult = applyRoles(root, roles, { force: Boolean(opts.force) });
  const compiled = compileHarnesses(root, {
    harnesses: opts.harnesses || SUPPORTED_HARNESSES,
    stacks: opts.stack || 'auto',
    roles,
    force: Boolean(opts.force),
  });
  const mirrored = mirrorSkillsForClaude(root);
  return { mode: 'init', createdEnv, hookInstalled, roleResult, mirrored, compiled };
}

function readFlagValue(argv, flag) {
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === flag) {
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) throw new Error(`Missing value for ${flag}`);
      return next;
    }
    if (argv[i].startsWith(`${flag}=`)) return argv[i].slice(flag.length + 1);
  }
  return undefined;
}

function main() {
  const argv = process.argv.slice(2);
  if (argv.includes('--help') || argv.includes('-h')) { console.log(USAGE); return; }
  const json = argv.includes('--json');
  const opts = {
    root: process.cwd(),
    role: readFlagValue(argv, '--role'),
    stack: readFlagValue(argv, '--stack'),
    harnesses: readFlagValue(argv, '--harnesses'),
    clean: argv.includes('--clean'),
    doctor: argv.includes('--doctor'),
    repair: argv.includes('--repair'),
    force: argv.includes('--force'),
    skipTools: argv.includes('--skip-tools'),
  };
  if (!json) console.log(`🚀 SolidStateNetwork Blueprint (${path.basename(opts.root)}) on ${os.platform()} (${os.arch()})`);
  const res = runInit(opts);
  if (res.mode === 'doctor') {
    console.log(JSON.stringify(res.report, null, 2));
    if (!res.report.ok) process.exit(1);
    return;
  }
  if (json) { console.log(JSON.stringify(res, null, 2)); return; }
  if (res.mode === 'clean') {
    console.log(`🧹 Cleaned ${res.removed.length} generated item(s): ${res.removed.join(', ') || 'none'}`);
    return;
  }
  console.log(`✅ Ready (mode: ${res.mode}, roles: ${res.compiled.roles.join(',')}, harnesses: ${res.compiled.harnesses.join(',')}, stacks: ${res.compiled.compiledStacks.join(',') || 'none'}, claude mirror: ${res.mirrored} skills)`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { main(); } catch (err) { console.error(`❌ ${err.message}`); process.exit(1); }
}
