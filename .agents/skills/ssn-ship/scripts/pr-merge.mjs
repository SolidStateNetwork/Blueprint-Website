#!/usr/bin/env node
/**
 * Copyright (c) 2026 SolidStateNetwork (MIT License)
 * Vendor-neutral GitHub CheckRun/StatusContext poller, bounded merge runner, and branch cleanup CLI.
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PASS_CONCLUSIONS = new Set(['success', 'neutral', 'skipped', 'SUCCESS']);
const FAIL_CONCLUSIONS = new Set([
  'failure',
  'timed_out',
  'cancelled',
  'action_required',
  'stale',
  'startup_failure',
  'FAILURE',
  'ERROR',
]);
const MERGE_METHODS = new Set(['squash', 'merge', 'rebase']);

export function encodeRefPath(ref) {
  const value = String(ref || '').trim();
  if (!value || /[\u0000-\u001f\u007f]/.test(value)) {
    throw new Error(`Invalid git ref: ${JSON.stringify(ref)}`);
  }
  const segments = value.split('/');
  for (const seg of segments) {
    if (!seg || seg === '.' || seg === '..') {
      throw new Error(`Unsafe git ref segment in: ${value}`);
    }
  }
  return segments.map((seg) => encodeURIComponent(seg)).join('/');
}

export function classifyChecks(checks) {
  const list = Array.isArray(checks) ? checks : [];
  const passed = [];
  const failed = [];
  const pending = [];
  const skipped = [];

  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const name = item.name || item.context || 'unnamed-check';
    const isStatusContext = item.state !== undefined && item.conclusion === undefined && item.status === undefined;

    if (isStatusContext) {
      const state = String(item.state || '').toUpperCase();
      if (state === 'SUCCESS') passed.push(name);
      else if (state === 'PENDING' || state === 'EXPECTED' || !state) pending.push(name);
      else failed.push({ name, reason: state });
      continue;
    }

    const status = String(item.status || '').toLowerCase();
    const conclusion = String(item.conclusion || '').toLowerCase();
    const state = String(item.state || '').toUpperCase();

    if (status && status !== 'completed') {
      pending.push(name);
      continue;
    }
    if (conclusion === 'skipped' || conclusion === 'neutral') {
      skipped.push(name);
      passed.push(name);
    } else if (PASS_CONCLUSIONS.has(conclusion) || PASS_CONCLUSIONS.has(state)) {
      passed.push(name);
    } else if (FAIL_CONCLUSIONS.has(conclusion) || FAIL_CONCLUSIONS.has(state)) {
      failed.push({ name, reason: conclusion || state });
    } else if (!conclusion && !state) {
      pending.push(name);
    } else {
      failed.push({ name, reason: conclusion || state });
    }
  }

  let state = 'empty';
  if (failed.length > 0) state = 'fail';
  else if (pending.length > 0) state = 'pending';
  else if (passed.length > 0) state = 'pass';

  return { state, total: list.length, passed, failed, pending, skipped };
}

export function parseMergeArgs(argv) {
  const opts = {
    pr: null,
    method: 'squash',
    timeoutSec: 300,
    pollSec: 10,
    deleteBranch: true,
    dryRun: false,
    json: false,
    repo: null,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--pr') opts.pr = argv[++i];
    else if (arg === '--method') opts.method = String(argv[++i] || '').toLowerCase();
    else if (arg === '--timeout-sec') opts.timeoutSec = Number(argv[++i]);
    else if (arg === '--poll-sec') opts.pollSec = Number(argv[++i]);
    else if (arg === '--repo') opts.repo = argv[++i];
    else if (arg === '--delete-branch') opts.deleteBranch = true;
    else if (arg === '--no-delete-branch') opts.deleteBranch = false;
    else if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--json') opts.json = true;
    else throw new Error(`Unknown flag: ${arg}`);
  }
  if (!opts.pr || !/^\d+$/.test(String(opts.pr))) {
    throw new Error('--pr <number> is required');
  }
  if (!MERGE_METHODS.has(opts.method)) {
    throw new Error(`Invalid --method: ${opts.method} (expected squash|merge|rebase)`);
  }
  if (!Number.isFinite(opts.timeoutSec) || opts.timeoutSec < 0 || opts.timeoutSec > 3600) {
    throw new Error('--timeout-sec must be between 0 and 3600');
  }
  if (!Number.isFinite(opts.pollSec) || opts.pollSec < 1 || opts.pollSec > 120) {
    throw new Error('--poll-sec must be between 1 and 120');
  }
  return opts;
}

function runGh(args) {
  const res = spawnSync('gh', args, {
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 8 * 1024 * 1024,
  });
  if (res.error) throw new Error(`gh execution failed: ${res.error.message}`);
  return res;
}

function fetchPrState(opts) {
  const args = ['pr', 'view', String(opts.pr), '--json', 'number,state,headRefName,baseRefName,statusCheckRollup,mergeStateStatus'];
  if (opts.repo) args.push('--repo', opts.repo);
  const res = runGh(args);
  if (res.status !== 0) throw new Error(`gh pr view failed: ${(res.stderr || res.stdout).trim()}`);
  return JSON.parse(res.stdout);
}

function sleepMs(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function runMergeFlow(opts) {
  const deadline = Date.now() + opts.timeoutSec * 1000;
  let attempts = 0;
  let pr;
  let summary;

  do {
    attempts += 1;
    pr = fetchPrState(opts);
    summary = classifyChecks(pr.statusCheckRollup || []);
    if (opts.dryRun || pr.state === 'MERGED' || summary.state === 'pass' || summary.state === 'fail') break;
    if (Date.now() >= deadline) break;
    sleepMs(Math.min(opts.pollSec * 1000, Math.max(0, deadline - Date.now())));
  } while (Date.now() <= deadline);

  const safeHead = pr.headRefName ? encodeRefPath(pr.headRefName) : '';
  const mergeArgs = ['pr', 'merge', String(opts.pr), `--${opts.method}`];
  if (opts.deleteBranch) mergeArgs.push('--delete-branch');
  if (opts.repo) mergeArgs.push('--repo', opts.repo);

  const report = {
    pr: Number(opts.pr),
    state: pr.state,
    headRef: pr.headRefName,
    encodedHeadRef: safeHead,
    baseRef: pr.baseRefName,
    method: opts.method,
    attempts,
    checks: summary,
    dryRun: opts.dryRun,
    merged: pr.state === 'MERGED',
    mergeCommand: `gh ${mergeArgs.join(' ')}`,
  };

  if (opts.dryRun || pr.state === 'MERGED') return { ok: true, report };
  if (summary.state === 'fail') return { ok: false, report, error: 'Checks failed; merge aborted.' };
  if (summary.state !== 'pass') return { ok: false, report, error: `Checks did not pass before timeout (${summary.state}).` };

  const mergeRes = runGh(mergeArgs);
  if (mergeRes.status !== 0) {
    return { ok: false, report, error: `gh pr merge failed: ${(mergeRes.stderr || mergeRes.stdout).trim()}` };
  }
  report.merged = true;
  report.state = 'MERGED';
  return { ok: true, report };
}

function main() {
  const opts = parseMergeArgs(process.argv.slice(2));
  const { ok, report, error } = runMergeFlow(opts);
  if (opts.json) console.log(JSON.stringify(error ? { ...report, error } : report, null, 2));
  else {
    console.log(`PR #${report.pr} (${report.headRef} -> ${report.baseRef}): checks=${report.checks.state} passed=${report.checks.passed.length} failed=${report.checks.failed.length} pending=${report.checks.pending.length}`);
    if (opts.dryRun) console.log(`Dry run command: ${report.mergeCommand}`);
    else if (report.merged) console.log(`Merged PR #${report.pr} via --${report.method}${opts.deleteBranch ? ' (branch cleanup requested)' : ''}`);
    if (error) console.error(error);
  }
  if (!ok) process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try { main(); } catch (err) {
    console.error(`pr-merge error: ${err.message}`);
    process.exit(1);
  }
}
