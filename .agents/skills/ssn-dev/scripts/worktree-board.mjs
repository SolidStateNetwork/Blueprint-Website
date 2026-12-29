#!/usr/bin/env node
/**
 * Copyright (c) 2026 SolidStateNetwork (MIT License)
 * Repository auditor and zero-touch git worktree merge-tree conflict & GC board.
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { IGNORED_DIRS, hermeticGitEnv, readTextSafe, runGit } from '../../../lib/ssn-fs.mjs';

const AGENTS_BUDGET_BYTES = 10 * 1024;
const TEST_FILE_RE = /(?:\.test|\.spec)\.[a-z0-9]+$|^test_.*\.py$|_test\.go$/i;
const MD_LINK_RE = /(?<!!)\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;

const toPosix = (p) => p.split(path.sep).join('/');

function walkFiles(root, current = root, predicate = () => true, out = []) {
  let entries = [];
  try { entries = fs.readdirSync(current, { withFileTypes: true }); } catch { return out; }
  for (const e of entries) {
    const full = path.join(current, e.name);
    if (e.isDirectory()) { if (!IGNORED_DIRS.has(e.name)) walkFiles(root, full, predicate, out); }
    else if (e.isFile() && predicate(e.name, full)) out.push(full);
  }
  return out;
}

export function checkMarkdownLinks(rootInput = '.') {
  const root = path.resolve(rootInput);
  const broken = [];
  for (const file of walkFiles(root, root, (name) => name.toLowerCase().endsWith('.md'))) {
    const raw = readTextSafe(file, { maxBytes: 512 * 1024 });
    if (!raw) continue;
    const stripped = raw.replace(/```[\s\S]*?```/g, '');
    const rel = toPosix(path.relative(root, file));
    for (const match of stripped.matchAll(MD_LINK_RE)) {
      const target = match[1].trim();
      if (!target || /^(?:https?:|mailto:|data:|#)/i.test(target)) continue;
      const clean = target.split('#')[0].split('?')[0];
      if (clean && !fs.existsSync(path.resolve(path.dirname(file), decodeURIComponent(clean)))) broken.push({ file: rel, target });
    }
  }
  return broken;
}

function findOrphanTestDirs(root) {
  return ['tests', 'test', '__tests__'].filter((name) => {
    const dir = path.join(root, name);
    return fs.existsSync(dir) && fs.statSync(dir).isDirectory() && walkFiles(dir, dir, (n) => TEST_FILE_RE.test(n)).length === 0;
  });
}

export function auditRepo(rootInput = '.') {
  const root = path.resolve(rootInput);
  const brokenLinks = checkMarkdownLinks(root);
  const orphanTestDirs = findOrphanTestDirs(root);
  const agentsPath = path.join(root, 'AGENTS.md');
  const agentsBytes = fs.existsSync(agentsPath) ? fs.statSync(agentsPath).size : 0;
  const agentsOverBudget = agentsBytes > AGENTS_BUDGET_BYTES;
  const warnings = [
    ...(agentsOverBudget ? [`AGENTS.md is ${agentsBytes} bytes (budget ${AGENTS_BUDGET_BYTES})`] : []),
    ...orphanTestDirs.map((d) => `Orphan test directory without test files: ${d}`),
  ];
  const errors = brokenLinks.map((b) => `Broken link in ${b.file}: ${b.target}`);
  return { ok: errors.length === 0 && !agentsOverBudget, agentsBytes, agentsBudgetBytes: AGENTS_BUDGET_BYTES, agentsOverBudget, brokenLinks, orphanTestDirs, errors, warnings };
}

const gitSafe = (cwd, args, opts = {}) => runGit(cwd, args, { ...opts, env: hermeticGitEnv() });

function parseWorktrees(raw) {
  const items = [];
  let cur = null;
  for (const token of String(raw || '').split('\0')) {
    if (!token) { if (cur && cur.path) items.push(cur); cur = null; continue; }
    if (token.startsWith('worktree ')) cur = { path: token.slice(9), head: '', branch: null, detached: false };
    else if (cur && token.startsWith('HEAD ')) cur.head = token.slice(5);
    else if (cur && token.startsWith('branch ')) cur.branch = token.slice(7).replace(/^refs\/heads\//, '');
    else if (cur && token === 'detached') cur.detached = true;
  }
  if (cur && cur.path) items.push(cur);
  return items;
}

function resolveBaseRef(root) {
  for (const c of ['main', 'master']) if (gitSafe(root, ['rev-parse', '--verify', `refs/heads/${c}`]).status === 0) return c;
  return 'HEAD';
}

function computePatchId(root, diffText) {
  if (!diffText || !diffText.trim()) return null;
  const res = gitSafe(root, ['patch-id', '--stable'], { input: diffText });
  if (res.status !== 0) return null;
  const id = (res.stdout || '').trim().split(/\s+/)[0];
  return id || null;
}

function getBasePatchIds(root, baseRef) {
  const ids = new Set();
  const log = gitSafe(root, ['log', '-n', '40', '--format=%H', baseRef]);
  if (log.status !== 0) return ids;
  for (const sha of (log.stdout || '').split(/\r?\n/).filter(Boolean)) {
    const show = gitSafe(root, ['diff-tree', '--no-commit-id', '-p', sha]);
    const pid = computePatchId(root, show.stdout);
    if (pid) ids.add(pid);
  }
  return ids;
}

function detectMerged(root, baseRef, headSha, basePatchIds) {
  if (!headSha || headSha === gitSafe(root, ['rev-parse', baseRef]).stdout.trim()) {
    return { merged: false, method: 'base' };
  }
  if (gitSafe(root, ['merge-base', '--is-ancestor', headSha, baseRef]).status === 0) {
    return { merged: true, method: 'ancestor' };
  }
  const cherry = gitSafe(root, ['cherry', baseRef, headSha]);
  const cherryLines = (cherry.stdout || '').split(/\r?\n/).filter(Boolean);
  if (cherry.status === 0 && cherryLines.length > 0 && cherryLines.every((l) => l.startsWith('-'))) {
    return { merged: true, method: 'cherry-rebase' };
  }
  const squashDiff = gitSafe(root, ['diff', `${baseRef}...${headSha}`]);
  const pid = computePatchId(root, squashDiff.stdout);
  if (pid && basePatchIds.has(pid)) return { merged: true, method: 'patch-id-squash' };
  return { merged: false, method: null };
}

function predictConflicts(root, baseRef, headSha) {
  if (!headSha) return [];
  const res = gitSafe(root, ['merge-tree', '--write-tree', '--name-only', '-z', baseRef, headSha]);
  if (res.status === 0) return [];
  const tokens = String(res.stdout || '').split('\0').filter(Boolean);
  return tokens.slice(1).map((t) => toPosix(t));
}

function collectHunks(root, baseRef, headSha) {
  const map = new Map();
  const res = gitSafe(root, ['diff', '-U0', `${baseRef}...${headSha}`]);
  if (res.status !== 0) return map;
  let file = '';
  for (const line of String(res.stdout || '').split(/\r?\n/)) {
    if (line.startsWith('+++ b/')) file = toPosix(line.slice(6));
    else if (file && line.startsWith('@@')) {
      const m = line.match(/@@ -(\d+)(?:,(\d+))?/);
      if (!m) continue;
      const start = Number(m[1]);
      const count = m[2] === undefined ? 1 : Number(m[2]);
      const end = count === 0 ? start : start + count - 1;
      if (!map.has(file)) map.set(file, []);
      map.get(file).push([start, end]);
    }
  }
  return map;
}

export function collectWorktreeBoard(rootInput = '.') {
  const root = path.resolve(rootInput);
  const wtRes = gitSafe(root, ['worktree', 'list', '--porcelain', '-z']);
  if (wtRes.status !== 0) return { ok: false, baseRef: null, worktrees: [], overlaps: [], error: (wtRes.stderr || '').trim() };
  const baseRef = resolveBaseRef(root);
  const rawList = parseWorktrees(wtRes.stdout);
  const basePatchIds = getBasePatchIds(root, baseRef);
  const hunkMaps = [];
  const worktrees = rawList.map((wt, idx) => {
    const isPrimary = idx === 0;
    const statusRes = gitSafe(wt.path, ['status', '--porcelain', '-z']);
    const dirtyCount = statusRes.status === 0 ? String(statusRes.stdout || '').split('\0').filter(Boolean).length : 0;
    const mergeInfo = isPrimary ? { merged: false, method: 'primary' } : detectMerged(root, baseRef, wt.head, basePatchIds);
    const conflicts = (!isPrimary && !mergeInfo.merged) ? predictConflicts(root, baseRef, wt.head) : [];
    const gcAction = isPrimary ? 'keep' : (mergeInfo.merged && dirtyCount === 0 ? 'remove' : (dirtyCount > 0 || conflicts.length > 0 ? 'salvage' : 'keep'));
    if (!isPrimary && !mergeInfo.merged) hunkMaps.push({ branch: wt.branch || wt.head.slice(0, 7), hunks: collectHunks(root, baseRef, wt.head) });
    return { path: toPosix(wt.path), branch: wt.branch, head: wt.head.slice(0, 12), detached: wt.detached, isPrimary, dirtyCount, merged: mergeInfo.merged, mergeMethod: mergeInfo.method, conflicts, gcAction };
  });
  const overlaps = [];
  for (let i = 0; i < hunkMaps.length; i += 1) {
    for (let j = i + 1; j < hunkMaps.length; j += 1) {
      for (const [file, rA] of hunkMaps[i].hunks.entries()) {
        const rB = hunkMaps[j].hunks.get(file);
        if (!rB) continue;
        if (rA.some(([a1, a2]) => rB.some(([b1, b2]) => a1 <= b2 && b1 <= a2))) {
          overlaps.push({ file, branches: [hunkMaps[i].branch, hunkMaps[j].branch] });
        }
      }
    }
  }
  return { ok: true, baseRef, worktrees, overlaps };
}

function main() {
  const args = process.argv.slice(2);
  let workspace = '.', board = false, strict = false, json = false;
  for (const a of args) {
    if (a === '--board') board = true;
    else if (a === '--strict') strict = true;
    else if (a === '--json') json = true;
    else if (!a.startsWith('-')) workspace = a;
    else throw new Error(`Unknown flag: ${a}`);
  }
  const audit = auditRepo(workspace);
  const wtBoard = board ? collectWorktreeBoard(workspace) : null;
  const out = wtBoard ? { ...audit, board: wtBoard } : audit;
  if (json) console.log(JSON.stringify(out, null, 2));
  else {
    console.log(`Repo audit: AGENTS.md=${audit.agentsBytes}/${audit.agentsBudgetBytes}B, brokenLinks=${audit.brokenLinks.length}, orphanTestDirs=${audit.orphanTestDirs.length}`);
    for (const e of audit.errors) console.log(`  [error] ${e}`);
    for (const w of audit.warnings) console.log(`  [warn] ${w}`);
    if (wtBoard) {
      console.log(`Worktree board (base=${wtBoard.baseRef}): ${wtBoard.worktrees.length} worktree(s), ${wtBoard.overlaps.length} hunk overlap(s)`);
      for (const wt of wtBoard.worktrees) console.log(`  [${wt.gcAction}] ${wt.branch || wt.head} dirty=${wt.dirtyCount} merged=${wt.merged} conflicts=${wt.conflicts.length}`);
    }
  }
  if (!audit.ok || (strict && audit.warnings.length > 0)) process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try { main(); } catch (err) {
    console.error(`worktree-board error: ${err.message}`);
    process.exit(1);
  }
}
