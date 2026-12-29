// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SolidStateNetwork

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { sanitizeMemoryPayload } from './ssn-shield-text.mjs';

export const MEMORY_KINDS = Object.freeze(['note', 'context', 'decision', 'fact', 'handoff', 'lesson', 'preference', 'runbook']);
export const MEMORY_SCOPES = Object.freeze(['project', 'team', 'session']);
export const DEFAULT_DB_REL_PATH = '.ai/.local/memory.sqlite';

const SLUG_RE = /^[a-z0-9][a-z0-9._-]{0,79}$/;
const MEM_ID_RE = /^mem_[a-z0-9][a-z0-9_-]{2,80}$/;

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS memories (
  id TEXT PRIMARY KEY, kind TEXT NOT NULL, scope TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL,
  tags TEXT NOT NULL DEFAULT '[]', source_harness TEXT NOT NULL DEFAULT 'ssn',
  status TEXT NOT NULL DEFAULT 'active', created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_memories_kind_scope ON memories(kind, scope, updated_at DESC);
CREATE VIRTUAL TABLE IF NOT EXISTS memories_fts USING fts5(id UNINDEXED, title, body, tags, tokenize='porter unicode61');
CREATE TRIGGER IF NOT EXISTS trg_memories_ai AFTER INSERT ON memories BEGIN
  INSERT INTO memories_fts(rowid, id, title, body, tags) VALUES (new.rowid, new.id, new.title, new.body, new.tags);
END;
CREATE TRIGGER IF NOT EXISTS trg_memories_ad AFTER DELETE ON memories BEGIN
  DELETE FROM memories_fts WHERE rowid = old.rowid;
END;
CREATE TRIGGER IF NOT EXISTS trg_memories_au AFTER UPDATE ON memories BEGIN
  DELETE FROM memories_fts WHERE rowid = old.rowid;
  INSERT INTO memories_fts(rowid, id, title, body, tags) VALUES (new.rowid, new.id, new.title, new.body, new.tags);
END;
CREATE TABLE IF NOT EXISTS instincts (
  id TEXT PRIMARY KEY, trigger_text TEXT NOT NULL, action_text TEXT NOT NULL, domain TEXT NOT NULL DEFAULT 'general',
  confidence REAL NOT NULL, evidence_count INTEGER NOT NULL DEFAULT 1, evidence_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'candidate', promoted_to TEXT, updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_instincts_conf ON instincts(confidence DESC, updated_at DESC);
`;

function assertNotSymlink(targetPath) {
  try { if (fs.lstatSync(targetPath).isSymbolicLink()) throw new Error(`Refusing symbolic link in memory path: ${targetPath}`); }
  catch (err) { if (!err || err.code !== 'ENOENT') throw err; }
}

export function resolveMemoryDbPath(rootOrDbPath = process.cwd()) {
  if (rootOrDbPath === ':memory:') return { dbPath: ':memory:', baseRoot: null };
  const resolved = path.resolve(String(rootOrDbPath || process.cwd()));
  assertNotSymlink(resolved);
  if (/\.(?:sqlite3?|db)$/i.test(resolved) || (fs.existsSync(resolved) && fs.lstatSync(resolved).isFile())) {
    assertNotSymlink(path.dirname(resolved));
    return { dbPath: resolved, baseRoot: path.dirname(resolved) };
  }
  const aiDir = path.join(resolved, '.ai');
  const localDir = path.join(aiDir, '.local');
  const dbPath = path.join(localDir, 'memory.sqlite');
  [aiDir, localDir, dbPath].forEach(assertNotSymlink);
  return { dbPath, baseRoot: resolved, localDir };
}

export function openMemoryDb(rootOrDbPath = process.cwd(), { createIfMissing = true } = {}) {
  const { dbPath, localDir } = resolveMemoryDbPath(rootOrDbPath);
  if (dbPath !== ':memory:') {
    if (!fs.existsSync(dbPath)) {
      if (!createIfMissing) return null;
      const dir = path.dirname(dbPath);
      fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
      assertNotSymlink(dir);
      if (localDir) {
        const gi = path.join(localDir, '.gitignore');
        assertNotSymlink(gi);
        if (!fs.existsSync(gi)) fs.writeFileSync(gi, '*\n!.gitignore\n', { encoding: 'utf8', mode: 0o600 });
      }
    }
    assertNotSymlink(dbPath);
  }
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON;');
  db.exec(SCHEMA_SQL);
  Object.defineProperty(db, 'ssnDbPath', { value: dbPath, enumerable: false });
  return db;
}

function assertCleanPayload(...parts) {
  const check = sanitizeMemoryPayload(parts.filter(Boolean).join('\n'));
  if (!check.ok) throw new Error(`Memory payload rejected: ${check.reasons.join('; ')}`);
}

const parseJsonArr = (raw) => { try { const v = JSON.parse(raw || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };

const mapMemory = (row, withBody = true) => ({
  id: row.id, kind: row.kind, scope: row.scope, title: row.title, tags: parseJsonArr(row.tags),
  sourceHarness: row.source_harness, status: row.status, createdAt: row.created_at, updatedAt: row.updated_at,
  ...(withBody ? { body: row.body } : {}),
});

const mapInstinct = (row) => ({
  id: row.id, trigger: row.trigger_text, action: row.action_text, domain: row.domain,
  confidence: row.confidence, evidenceCount: row.evidence_count, evidence: parseJsonArr(row.evidence_json),
  status: row.status, promotedTo: row.promoted_to, updatedAt: row.updated_at,
});

export function saveMemory(db, { id, kind = 'note', scope = 'project', title, body, tags = [], sourceHarness = 'ssn' } = {}) {
  const cleanTitle = String(title ?? '').trim();
  const cleanBody = String(body ?? '').trim();
  if (!cleanTitle || cleanTitle.length > 200) throw new Error('title must be 1..200 characters');
  if (!cleanBody) throw new Error('body must be non-empty');
  if (!MEMORY_KINDS.includes(kind)) throw new Error(`Invalid memory kind: ${kind}`);
  if (!MEMORY_SCOPES.includes(scope)) throw new Error(`Invalid memory scope: ${scope}`);
  const harness = String(sourceHarness || 'ssn').trim().toLowerCase();
  if (!SLUG_RE.test(harness)) throw new Error(`Invalid sourceHarness slug: ${harness}`);
  if (!Array.isArray(tags) || tags.length > 32) throw new Error('tags must be an array of <=32 slugs');
  const normTags = [...new Set(tags.map((t) => String(t).trim().toLowerCase()))];
  if (normTags.some((t) => !SLUG_RE.test(t))) throw new Error('Each tag must be a lowercase slug');

  const now = new Date().toISOString();
  const memId = id ? String(id).trim() : `mem_${now.slice(0, 10).replace(/-/g, '')}_${crypto.randomBytes(8).toString('hex')}`;
  if (!MEM_ID_RE.test(memId)) throw new Error(`Invalid memory id: ${memId}`);
  assertCleanPayload(cleanTitle, cleanBody, normTags.join(' '));

  db.prepare('INSERT INTO memories (id, kind, scope, title, body, tags, source_harness, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, \'active\', ?, ?)')
    .run(memId, kind, scope, cleanTitle, cleanBody, JSON.stringify(normTags), harness, now, now);
  return readMemory(db, memId);
}

export function readMemory(db, id) {
  const cleanId = String(id ?? '').trim();
  if (!MEM_ID_RE.test(cleanId)) return null;
  const row = db.prepare('SELECT * FROM memories WHERE id = ?').get(cleanId);
  return row ? mapMemory(row, true) : null;
}

export function searchMemories(db, { query = '', kind, scope, limit = 10 } = {}) {
  const cap = Math.max(1, Math.min(100, Number.parseInt(String(limit), 10) || 10));
  const tokens = (String(query ?? '').match(/[\p{L}\p{N}_]+/gu) || []).slice(0, 16);
  const filters = ["m.status = 'active'"];
  const params = [];
  if (kind) { filters.push('m.kind = ?'); params.push(String(kind)); }
  if (scope) { filters.push('m.scope = ?'); params.push(String(scope)); }

  const rows = tokens.length > 0
    ? db.prepare(`SELECT m.*, -bm25(memories_fts, 0.0, 8.0, 1.0, 4.0) AS score FROM memories_fts JOIN memories m ON m.rowid = memories_fts.rowid WHERE memories_fts MATCH ? AND ${filters.join(' AND ')} ORDER BY score DESC, m.updated_at DESC LIMIT ?`)
      .all(tokens.map((t) => `"${t.replace(/"/g, '""')}"*`).join(' OR '), ...params, cap)
    : db.prepare(`SELECT m.*, 0.0 AS score FROM memories m WHERE ${filters.join(' AND ')} ORDER BY m.updated_at DESC LIMIT ?`)
      .all(...params, cap);

  return rows.map((row) => {
    const text = String(row.body || '').replace(/\s+/g, ' ').trim();
    const excerpt = text.length <= 240 ? text : `${text.slice(0, 237)}...`;
    return { ...mapMemory(row, false), excerpt, score: Number(Number(row.score || 0).toFixed(6)) };
  });
}

export function upsertInstinct(db, { id, trigger, action, domain = 'general', outcome = 'confirm', evidence = '' } = {}) {
  const cleanId = String(id ?? '').trim().toLowerCase();
  const cleanTrigger = String(trigger ?? '').trim();
  const cleanAction = String(action ?? '').trim();
  const cleanDomain = String(domain || 'general').trim().toLowerCase();
  const cleanEvidence = String(evidence ?? '').trim();
  if (!SLUG_RE.test(cleanId)) throw new Error(`Invalid instinct id slug: ${cleanId}`);
  if (!cleanTrigger || cleanTrigger.length > 300) throw new Error('trigger must be 1..300 characters');
  if (!cleanAction || cleanAction.length > 600) throw new Error('action must be 1..600 characters');
  if (!SLUG_RE.test(cleanDomain)) throw new Error(`Invalid domain slug: ${cleanDomain}`);
  if (outcome !== 'confirm' && outcome !== 'contradict') throw new Error('outcome must be confirm or contradict');
  assertCleanPayload(cleanId, cleanTrigger, cleanAction, cleanEvidence);

  const prev = db.prepare('SELECT * FROM instincts WHERE id = ?').get(cleanId);
  const prevEv = prev ? parseJsonArr(prev.evidence_json) : [];
  const nextEv = cleanEvidence ? [...prevEv, cleanEvidence].slice(-10) : prevEv;
  const evidenceCount = outcome === 'confirm' ? ((prev ? prev.evidence_count : 0) + 1) : (prev ? prev.evidence_count : 1);
  const confidence = outcome === 'confirm'
    ? Number(Math.min(0.95, 0.30 + 0.15 * Math.log2(evidenceCount)).toFixed(4))
    : Number(Math.max(0.1, (prev ? prev.confidence : 0.30) - 0.15).toFixed(4));
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO instincts (id, trigger_text, action_text, domain, confidence, evidence_count, evidence_json, status, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'candidate', ?)
    ON CONFLICT(id) DO UPDATE SET
      trigger_text = excluded.trigger_text, action_text = excluded.action_text, domain = excluded.domain,
      confidence = excluded.confidence, evidence_count = excluded.evidence_count,
      evidence_json = excluded.evidence_json, updated_at = excluded.updated_at
  `).run(cleanId, cleanTrigger, cleanAction, cleanDomain, confidence, evidenceCount, JSON.stringify(nextEv), now);
  return mapInstinct(db.prepare('SELECT * FROM instincts WHERE id = ?').get(cleanId));
}

export function listInstincts(db, { minConfidence = 0, domain, limit = 20 } = {}) {
  const cap = Math.max(1, Math.min(100, Number.parseInt(String(limit), 10) || 20));
  const floor = Number.isFinite(Number(minConfidence)) ? Number(minConfidence) : 0;
  const clauses = ['confidence >= ?', "status != 'archived'"];
  const params = [floor];
  if (domain) { clauses.push('domain = ?'); params.push(String(domain).trim().toLowerCase()); }
  return db.prepare(`SELECT * FROM instincts WHERE ${clauses.join(' AND ')} ORDER BY confidence DESC, updated_at DESC LIMIT ?`)
    .all(...params, cap).map(mapInstinct);
}

export function formatInstinctPromotion(db, id, { minConfidence = 0.8, force = false } = {}) {
  const row = db.prepare('SELECT * FROM instincts WHERE id = ?').get(String(id ?? '').trim().toLowerCase());
  if (!row) throw new Error(`Instinct not found: ${id}`);
  const inst = mapInstinct(row);
  if (!force && inst.confidence < minConfidence) {
    throw new Error(`Instinct "${inst.id}" confidence (${inst.confidence}) is below threshold (${minConfidence})`);
  }
  const markdown = [
    `### Pattern: ${inst.id} (${inst.domain})`,
    `- **Trigger:** ${inst.trigger}`,
    `- **Rule:** ${inst.action}`,
    `- **Evidence:** ${inst.evidenceCount} observations (${Math.round(inst.confidence * 100)}% confidence, updated ${inst.updatedAt.slice(0, 10)})`,
  ].join('\n');
  return { id: inst.id, eligible: true, targetFile: '.ai/05-patterns.md', markdown, instinct: inst };
}

export function getMemoryDoctor(db, dbPath = db?.ssnDbPath || ':memory:') {
  const issues = [];
  if (dbPath && dbPath !== ':memory:') { try { assertNotSymlink(dbPath); } catch (err) { issues.push(err.message); } }
  const integrityVal = String(Object.values(db.prepare('PRAGMA integrity_check').get() || {})[0] || '');
  const integrityOk = integrityVal.toLowerCase() === 'ok';
  if (!integrityOk) issues.push(`SQLite integrity check failed: ${integrityVal}`);
  const journalMode = String(Object.values(db.prepare('PRAGMA journal_mode').get() || {})[0] || '').toLowerCase();
  const memoryCount = Number(db.prepare('SELECT COUNT(*) AS c FROM memories').get()?.c || 0);
  const ftsCount = Number(db.prepare('SELECT COUNT(*) AS c FROM memories_fts').get()?.c || 0);
  const instinctCount = Number(db.prepare('SELECT COUNT(*) AS c FROM instincts').get()?.c || 0);
  const ftsSynced = memoryCount === ftsCount;
  if (!ftsSynced) issues.push(`FTS5 row mismatch (memories=${memoryCount}, fts=${ftsCount})`);
  return { ok: issues.length === 0, dbPath, journalMode, integrityOk, ftsSynced, memoryCount, instinctCount, issues };
}
