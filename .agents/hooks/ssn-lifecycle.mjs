#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SolidStateNetwork

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { readTextSafe, runGit } from '../lib/ssn-fs.mjs';
import { scanTextHygiene } from '../lib/ssn-shield-text.mjs';
import {
  formatLifecycleResponse, isHookActive, normalizeHookInput,
  readBoundedStdin, resolveHookRuntime, resolveWorkspaceRoot, writeAndExit,
} from './ssn-hook-protocol.mjs';

const CODE_EXTS = new Set(['.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.py', '.go', '.rs', '.java', '.cs', '.rb', '.sh']);
const REPLAY_OPEN = '[HISTORICAL CONTEXT ONLY — DO NOT RE-EXECUTE COMMANDS]';
const REPLAY_CLOSE = '[/HISTORICAL CONTEXT ONLY]';

function dbExistsForTarget(rootOrDbPath) {
  if (rootOrDbPath === ':memory:') return true;
  const resolved = path.resolve(String(rootOrDbPath || process.cwd()));
  if (/\.(?:sqlite3?|db)$/i.test(resolved)) return fs.existsSync(resolved);
  return fs.existsSync(path.join(resolved, '.ai', '.local', 'memory.sqlite'));
}

export async function handleSessionStart({ root = process.cwd(), dbPath, maxChars = 2000 } = {}) {
  const target = dbPath || root;
  if (!dbExistsForTarget(target) || maxChars <= 0) return { context: '' };
  const memMod = await import('../lib/ssn-memory-db.mjs');
  const db = memMod.openMemoryDb(target, { createIfMissing: false });
  if (!db) return { context: '' };
  try {
    const handoffs = memMod.searchMemories(db, { kind: 'handoff', limit: 1 });
    const instincts = memMod.listInstincts(db, { minConfidence: 0.7, limit: 5 });
    if (!handoffs.length && !instincts.length) return { context: '' };

    const sections = [];
    if (handoffs.length) {
      const full = memMod.readMemory(db, handoffs[0].id);
      const summary = String(full?.body || handoffs[0].excerpt || '').trim();
      sections.push(`Latest Handoff (${handoffs[0].title}):\n${summary}`);
    }
    if (instincts.length) {
      const lines = instincts.map((i) => `- [${i.domain} ${Math.round(i.confidence * 100)}%] When ${i.trigger}: ${i.action}`);
      sections.push(`Active Instincts:\n${lines.join('\n')}`);
    }
    const envelopeOverhead = REPLAY_OPEN.length + REPLAY_CLOSE.length + 2;
    const bodyBudget = Math.max(0, maxChars - envelopeOverhead);
    let body = sections.join('\n\n');
    if (body.length > bodyBudget) body = `${body.slice(0, Math.max(0, bodyBudget - 3)).trimEnd()}...`;
    return { context: `${REPLAY_OPEN}\n${body}\n${REPLAY_CLOSE}`.slice(0, maxChars) };
  } finally {
    db.close();
  }
}

export function handleStop(rawEvent = {}, options = {}) {
  const profile = options.profile || 'standard';
  const disabledHooks = options.disabledHooks || new Set();
  if (!isHookActive('stop:hygiene-scan', { profile, disabledHooks })) return { continueLoop: false };

  const ev = normalizeHookInput(rawEvent, options.harness || 'claude');
  if (ev.stopLoopActive) return { continueLoop: false };
  const root = options.root ? path.resolve(options.root) : ev.cwd;

  const gitRes = runGit(root, ['status', '--porcelain']);
  if (!gitRes.ok || !gitRes.stdout.trim()) return { continueLoop: false };

  const findings = [];
  for (const line of gitRes.stdout.split(/\r?\n/)) {
    if (line.length < 4) continue;
    const status = line.slice(0, 2);
    if (status.includes('D')) continue;
    const rawRel = line.slice(3).trim();
    const rel = (rawRel.includes(' -> ') ? rawRel.split(' -> ').pop() : rawRel).replace(/^"|"$/g, '').replace(/\\/g, '/');
    if (!rel || rel.startsWith('.ai/.local/') || rel.startsWith('.git/') || rel === '.env' || rel.startsWith('.env.')) continue;
    const full = path.resolve(root, rel);
    const content = readTextSafe(full, { maxBytes: 512 * 1024, rejectSymlink: true });
    if (content === null) continue;
    const ext = path.extname(rel).toLowerCase();
    const res = scanTextHygiene(content, { isMarkdown: ext === '.md' || ext === '.mdx', isCode: CODE_EXTS.has(ext) });
    for (const err of res.errors) findings.push(`${rel}: ${err}`);
    if (findings.length >= 8) break;
  }
  if (!findings.length) return { continueLoop: false };
  return {
    continueLoop: true,
    reason: `SSN Stop hygiene check flagged modified files: ${findings.slice(0, 5).join('; ')}`,
  };
}

function readFlag(args, flag, fallback) {
  const idx = args.indexOf(flag);
  return idx >= 0 && args[idx + 1] !== undefined ? args[idx + 1] : fallback;
}

export async function runLifecycleCli(argv = [], { root = process.cwd(), dbPath } = {}) {
  const [sub = 'status', ...rest] = argv;
  const target = dbPath || root;
  const memMod = await import('../lib/ssn-memory-db.mjs');

  if (sub === 'status') {
    const db = memMod.openMemoryDb(target, { createIfMissing: rest.includes('--init') });
    if (!db) {
      const info = memMod.resolveMemoryDbPath(target);
      return { ok: true, initialized: false, dbPath: info.dbPath, memoryCount: 0, instinctCount: 0, issues: [] };
    }
    try { return { initialized: true, ...memMod.getMemoryDoctor(db) }; } finally { db.close(); }
  }
  if (sub === 'search') {
    const query = rest.filter((a) => !a.startsWith('--')).join(' ');
    const db = memMod.openMemoryDb(target, { createIfMissing: false });
    if (!db) return { results: [] };
    try { return { results: memMod.searchMemories(db, { query, kind: readFlag(rest, '--kind', undefined) }) }; } finally { db.close(); }
  }
  if (sub === 'instincts') {
    const db = memMod.openMemoryDb(target, { createIfMissing: false });
    if (!db) return { instincts: [] };
    const minConfidence = Number(readFlag(rest, '--min', '0')) || 0;
    try { return { instincts: memMod.listInstincts(db, { minConfidence, domain: readFlag(rest, '--domain', undefined) }) }; } finally { db.close(); }
  }
  if (sub === 'promote') {
    const id = rest.find((a) => !a.startsWith('--'));
    if (!id) throw new Error('Usage: cli promote <instinct-id> [--force]');
    const db = memMod.openMemoryDb(target, { createIfMissing: false });
    if (!db) throw new Error('Memory database is not initialized.');
    try { return memMod.formatInstinctPromotion(db, id, { force: rest.includes('--force') }); } finally { db.close(); }
  }
  if (sub === 'export') {
    const outFile = rest.find((a) => !a.startsWith('--'));
    const db = memMod.openMemoryDb(target, { createIfMissing: false });
    const bundle = { schema: 'ssn.memory.export.v1', exportedAt: new Date().toISOString(), memories: [], instincts: [] };
    if (db) {
      try {
        bundle.memories = db.prepare("SELECT * FROM memories WHERE status = 'active' ORDER BY created_at ASC").all()
          .map((r) => memMod.readMemory(db, r.id)).filter(Boolean);
        bundle.instincts = memMod.listInstincts(db, { minConfidence: 0.5, limit: 100 });
      } finally { db.close(); }
    }
    if (outFile) fs.writeFileSync(path.resolve(root, outFile), `${JSON.stringify(bundle, null, 2)}\n`, 'utf8');
    return bundle;
  }
  if (sub === 'import') {
    const inFile = rest.find((a) => !a.startsWith('--'));
    if (!inFile) throw new Error('Usage: cli import <bundle.json>');
    const raw = JSON.parse(fs.readFileSync(path.resolve(root, inFile), 'utf8'));
    const db = memMod.openMemoryDb(target, { createIfMissing: true });
    let importedMemories = 0;
    let importedInstincts = 0;
    try {
      for (const m of Array.isArray(raw?.memories) ? raw.memories : []) {
        if (m?.id && memMod.readMemory(db, m.id)) continue;
        memMod.saveMemory(db, m);
        importedMemories++;
      }
      for (const inst of Array.isArray(raw?.instincts) ? raw.instincts : []) {
        memMod.upsertInstinct(db, { id: inst.id, trigger: inst.trigger, action: inst.action, domain: inst.domain, outcome: 'confirm' });
        importedInstincts++;
      }
      return { ok: true, importedMemories, importedInstincts };
    } finally { db.close(); }
  }
  if (sub === 'prune') {
    const days = Math.max(1, Number.parseInt(String(readFlag(rest, '--days', '30')), 10) || 30);
    const maxConf = Number(readFlag(rest, '--max-conf', '0.45')) || 0.45;
    const cutoff = new Date(Date.now() - days * 86400000).toISOString();
    const db = memMod.openMemoryDb(target, { createIfMissing: false });
    if (!db) return { ok: true, pruned: 0 };
    try {
      const info = db.prepare("DELETE FROM instincts WHERE status = 'candidate' AND confidence <= ? AND updated_at < ?").run(maxConf, cutoff);
      return { ok: true, pruned: Number(info?.changes || 0) };
    } finally { db.close(); }
  }
  throw new Error(`Unknown cli subcommand: ${sub}`);
}

async function main() {
  const argv = process.argv.slice(2);
  if (argv[0] === 'cli') {
    const out = await runLifecycleCli(argv.slice(1), { root: resolveWorkspaceRoot(process.cwd()) });
    writeAndExit({ stdout: typeof out?.markdown === 'string' && argv[1] === 'promote' ? `${out.markdown}\n` : `${JSON.stringify(out, null, 2)}\n`, exitCode: 0 });
    return;
  }
  const runtime = resolveHookRuntime(process.env, argv);
  const stdin = await readBoundedStdin();
  let parsed = {};
  if (stdin.raw.trim()) { try { parsed = JSON.parse(stdin.raw); } catch { parsed = {}; } }
  const event = runtime.eventName || parsed?.hookEventName || parsed?.hook_event_name || 'SessionStart';
  const root = resolveWorkspaceRoot(parsed?.cwd || parsed?.workspacePaths?.[0]);
  if (runtime.profile === 'off') { writeAndExit(formatLifecycleResponse(event, {}, runtime.harness)); return; }
  const payload = event === 'Stop' ? handleStop(parsed, { ...runtime, root }) : await handleSessionStart({ root });
  writeAndExit(formatLifecycleResponse(event, payload, runtime.harness));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => writeAndExit({ stderr: `[SSN Lifecycle] ${err.message}\n`, exitCode: 1 }));
}
