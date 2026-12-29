#!/usr/bin/env node
/**
 * Copyright (c) 2026 SolidStateNetwork (MIT License)
 * Diff reviewer checking high-risk/do-not-edit paths, file size, blast radius, and 5 dimensions.
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { IGNORED_DIRS, countLines, loadDevProfile, matchesAny, readTextSafe, runGit } from '../../../lib/ssn-fs.mjs';

const CODE_EXT_RE = /\.(?:m?js|cjs|ts|tsx|jsx|py|go|rs|java|cs|rb|php)$/i;
const TEST_FILE_RE = /(?:^|\/)(?:tests?|__tests__|spec)\/|(?:\.test|\.spec)\.[a-z0-9]+$/i;
const STUB_RE = /\b(?:TODO|FIXME):\s*implement\s+later\b/i;
const EMPTY_CATCH_RE = /\bcatch\s*(?:\([^)]*\))?\s*\{\s*\}/;
const EXPORT_DECL_RE = /^export\s+(?:async\s+)?(?:function|const|let|class|default)\s+([A-Za-z_$][A-Za-z0-9_$]*)/;
const toPosix = (p) => p.split(path.sep).join('/');

function parseNumstat(output) {
  const stats = new Map();
  for (const line of String(output || '').split(/\r?\n/)) {
    const parts = line.split('\t');
    if (parts.length < 3) continue;
    stats.set(toPosix(parts.slice(2).join('\t')), { added: parts[0] === '-' ? 0 : Number(parts[0]) || 0, deleted: parts[1] === '-' ? 0 : Number(parts[1]) || 0 });
  }
  return stats;
}

function parseNameStatus(output) {
  const files = [];
  for (const line of String(output || '').split(/\r?\n/)) {
    if (!line) continue;
    const parts = line.split('\t');
    const code = parts[0].charAt(0);
    const file = toPosix(parts.length >= 3 ? parts[2] : parts[1]);
    if (file) files.push({ status: code, file });
  }
  return files;
}

function collectSourceFiles(root, current = root, out = []) {
  let entries = [];
  try { entries = fs.readdirSync(current, { withFileTypes: true }); } catch { return out; }
  for (const e of entries) {
    if (e.isDirectory()) {
      if (IGNORED_DIRS.has(e.name)) continue;
      collectSourceFiles(root, path.join(current, e.name), out);
    } else if (e.isFile() && CODE_EXT_RE.test(e.name)) {
      out.push(toPosix(path.relative(root, path.join(current, e.name))));
    }
  }
  return out;
}

function findImporters(root, targetFiles, allSources) {
  const impact = [];
  const contents = new Map();
  for (const src of allSources) {
    const raw = readTextSafe(path.join(root, src), { maxBytes: 256 * 1024 });
    if (raw) contents.set(src, raw);
  }
  for (const target of targetFiles) {
    const base = path.posix.basename(target).replace(/\.[a-z0-9]+$/i, '');
    if (base.length < 3 || base === 'index') continue;
    const stemRe = new RegExp(`(?:from|require\\(|import\\()['"][^'"]*\\b${base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:\\.[a-z0-9]+)?['"]`);
    const importers = [];
    for (const [src, text] of contents.entries()) {
      if (src === target) continue;
      if (stemRe.test(text)) importers.push(src);
    }
    if (importers.length > 0) impact.push({ file: target, importers: importers.sort() });
  }
  return impact;
}

function extractDiffSignals(diffText) {
  const signals = { stubs: [], emptyCatches: [], changedExports: [] };
  let currentFile = '';
  for (const line of String(diffText || '').split(/\r?\n/)) {
    if (line.startsWith('+++ b/')) {
      currentFile = toPosix(line.slice(6));
      continue;
    }
    if (line.startsWith('+') && !line.startsWith('+++')) {
      const added = line.slice(1);
      if (STUB_RE.test(added)) signals.stubs.push(currentFile);
      if (EMPTY_CATCH_RE.test(added)) signals.emptyCatches.push(currentFile);
      const ex = added.match(EXPORT_DECL_RE);
      if (ex) signals.changedExports.push(`${currentFile}:${ex[1]}`);
    } else if (line.startsWith('-') && !line.startsWith('---')) {
      const removed = line.slice(1);
      const ex = removed.match(EXPORT_DECL_RE);
      if (ex) signals.changedExports.push(`${currentFile}:${ex[1]} (removed/modified)`);
    }
  }
  signals.stubs = [...new Set(signals.stubs)];
  signals.emptyCatches = [...new Set(signals.emptyCatches)];
  signals.changedExports = [...new Set(signals.changedExports)];
  return signals;
}

export function reviewDiff(rootInput = '.', opts = {}) {
  const root = path.resolve(rootInput);
  const profile = loadDevProfile(root) || {};
  const highRiskGlobs = Array.isArray(profile.highRisk) ? profile.highRisk : [];
  const doNotEditGlobs = Array.isArray(profile.doNotEdit) ? profile.doNotEdit : [];
  const allowGlobs = Array.isArray(opts.allow) ? opts.allow : [];
  const fileLimit = Number.isFinite(opts.fileLimit) && opts.fileLimit > 0
    ? opts.fileLimit
    : (Number(profile.fileLimit) || 300);

  const rangeArgs = opts.staged ? ['--cached'] : (opts.base ? [opts.base] : []);
  const nameRes = runGit(root, ['diff', '--name-status', ...rangeArgs]);
  if (nameRes.status !== 0) {
    throw new Error(`git diff failed: ${(nameRes.stderr || nameRes.stdout || '').trim()}`);
  }
  const numRes = runGit(root, ['diff', '--numstat', ...rangeArgs]);
  const patchRes = runGit(root, ['diff', '-U0', ...rangeArgs]);

  const changed = parseNameStatus(nameRes.stdout);
  const stats = parseNumstat(numRes.stdout);
  const signals = extractDiffSignals(patchRes.stdout);
  const blocking = [];
  const warnings = [];
  const touchedCode = [];
  const touchedTests = [];

  for (const item of changed) {
    const file = item.file;
    const isAllowed = allowGlobs.length > 0 && matchesAny(file, allowGlobs);
    if (doNotEditGlobs.length > 0 && matchesAny(file, doNotEditGlobs) && !isAllowed) {
      blocking.push({ dim: 'scope', rule: 'do-not-edit', file, detail: 'Matches do-not-edit policy without --allow' });
    }
    if (highRiskGlobs.length > 0 && matchesAny(file, highRiskGlobs)) {
      warnings.push({ dim: 'security', rule: 'high-risk', file, detail: 'High-risk file modified; verify carefully' });
    }
    if (item.status !== 'D') {
      const full = path.join(root, file);
      if (fs.existsSync(full) && CODE_EXT_RE.test(file)) {
        const lines = countLines(full);
        if (lines > fileLimit) {
          warnings.push({ dim: 'maintainability', rule: 'file-limit', file, detail: `${lines} lines exceeds limit ${fileLimit}` });
        }
      }
    }
    if (CODE_EXT_RE.test(file)) {
      if (TEST_FILE_RE.test(file)) touchedTests.push(file);
      else touchedCode.push(file);
    }
  }

  for (const f of signals.stubs) blocking.push({ dim: 'correctness', rule: 'stub-marker', file: f, detail: 'Unfinished stub marker added' });
  for (const f of signals.emptyCatches) warnings.push({ dim: 'correctness', rule: 'empty-catch', file: f, detail: 'Empty catch block added' });
  if (touchedCode.length > 0 && touchedTests.length === 0) {
    warnings.push({ dim: 'tests', rule: 'missing-tests', file: touchedCode[0], detail: `${touchedCode.length} source file(s) changed without test updates` });
  }

  const allSources = collectSourceFiles(root);
  const blastRadius = findImporters(root, touchedCode, allSources);
  const totalAdded = [...stats.values()].reduce((s, v) => s + v.added, 0);
  const totalDeleted = [...stats.values()].reduce((s, v) => s + v.deleted, 0);
  const dimensions = {
    scope: blocking.some((b) => b.dim === 'scope') ? 'fail' : 'pass',
    correctness: blocking.some((b) => b.dim === 'correctness') ? 'fail' : (warnings.some((w) => w.dim === 'correctness') ? 'warn' : 'pass'),
    security: warnings.some((w) => w.dim === 'security') ? 'warn' : 'pass',
    tests: warnings.some((w) => w.dim === 'tests') ? 'warn' : 'pass',
    maintainability: warnings.some((w) => w.dim === 'maintainability') ? 'warn' : 'pass',
  };
  const ok = blocking.length === 0 && (!opts.strict || warnings.length === 0);
  return {
    ok,
    mode: opts.staged ? 'staged' : (opts.base ? `base:${opts.base}` : 'working-tree'),
    fileLimit,
    filesChanged: changed.length,
    totalAdded,
    totalDeleted,
    dimensions,
    blocking,
    warnings,
    changedExports: signals.changedExports,
    blastRadius,
  };
}

function parseArgs(argv) {
  const opts = { workspace: '.', base: null, staged: false, allow: [], fileLimit: null, strict: false, json: false };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--base') opts.base = argv[++i];
    else if (a === '--staged') opts.staged = true;
    else if (a === '--allow') opts.allow.push(argv[++i]);
    else if (a === '--file-limit') opts.fileLimit = Number(argv[++i]);
    else if (a === '--strict') opts.strict = true;
    else if (a === '--json') opts.json = true;
    else if (!a.startsWith('-')) opts.workspace = a;
    else throw new Error(`Unknown flag: ${a}`);
  }
  return opts;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const report = reviewDiff(opts.workspace, opts);
  if (opts.json) console.log(JSON.stringify(report, null, 2));
  else {
    console.log(`Diff review (${report.mode}): ${report.filesChanged} file(s), +${report.totalAdded}/-${report.totalDeleted}, blocking=${report.blocking.length}, warnings=${report.warnings.length}`);
    for (const [k, v] of Object.entries(report.dimensions)) console.log(`  [${v}] ${k}`);
    for (const f of [...report.blocking, ...report.warnings]) console.log(`  - ${f.rule} (${f.file}): ${f.detail}`);
    if (report.blastRadius.length > 0) {
      console.log('Blast radius:');
      for (const b of report.blastRadius) console.log(`  - ${b.file} <- ${b.importers.join(', ')}`);
    }
  }
  if (!report.ok) process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try { main(); } catch (err) { console.error(`diff-review error: ${err.message}`); process.exit(1); }
}
