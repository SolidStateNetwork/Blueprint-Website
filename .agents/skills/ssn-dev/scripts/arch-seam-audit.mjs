#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SolidStateNetwork

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { matchesAny, readTextSafe, runGit } from '../../../lib/ssn-fs.mjs';

const SKIP_DIRS = new Set(['.git', 'node_modules', 'vendor', 'dist', 'build', 'target', 'out', 'coverage', '.venv', '__pycache__', 'shots', '.claude', '.cursor', '.gemini', '.opencode', '.codex', '.cline', '.qoder', '.ai']);
const SRC_EXT_RE = /\.(?:m?js|cjs|ts|tsx|jsx|py|go|rs)$/i;
const TEST_RE = /(?:^|\/)(?:tests?|__tests__|spec)\/|(?:\.test|\.spec|_test)\.[a-z0-9]+$/i;
const BARREL_RE = /^(?:index\.(?:m?js|cjs|ts|tsx|jsx)|__init__\.py|mod\.rs)$/i;
const JS_EXTS = ['', '.mjs', '.js', '.cjs', '.ts', '.tsx', '.jsx', '/index.mjs', '/index.js', '/index.ts'];
const toPosix = (p) => p.split(path.sep).join('/');
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

function collectFiles(root, dir = root, out = []) {
  let entries = [];
  try { entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name)); } catch { return out; }
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory() && !SKIP_DIRS.has(e.name)) collectFiles(root, full, out);
    else if (e.isFile() && SRC_EXT_RE.test(e.name)) out.push(toPosix(path.relative(root, full)));
  }
  return out;
}

function resolveJsTarget(fromRel, spec, fileSet) {
  if (!spec.startsWith('.')) return null;
  const base = path.posix.normalize(path.posix.join(path.posix.dirname(fromRel), spec));
  for (const ext of JS_EXTS) {
    if (fileSet.has(base + ext)) return base + ext;
    if (ext && spec.endsWith('.js') && fileSet.has(base.replace(/\.js$/, ext))) return base.replace(/\.js$/, ext);
  }
  return null;
}

function parseFileEdges(rel, text, fileSet, goModule, filesByDir) {
  const edges = [], ext = path.posix.extname(rel).toLowerCase(), dir = path.posix.dirname(rel);
  let reexports = 0, logicLines = 0;
  if (/\.(?:m?js|cjs|ts|tsx|jsx)$/.test(ext)) {
    for (const line of text.split(/\r?\n/)) {
      const t = line.trim();
      if (!t || t.startsWith('//') || t.startsWith('/*') || t.startsWith('*')) continue;
      if (/^export\s+(?:\*|\{[^}]*\})\s+from\s+['"]/.test(t)) reexports += 1;
      else if (!/^(?:import|export\s+type)\b/.test(t)) logicLines += 1;
    }
    for (const m of text.matchAll(/\b(?:import|export)\s+([^;]*?\s+from\s+)?['"]([^'"]+)['"]/g)) {
      const to = resolveJsTarget(rel, m[2], fileSet);
      if (to && to !== rel) edges.push({ to, kind: /\btype\b/.test(m[1] || '') ? 'type' : 'eager' });
    }
    for (const [re, kind] of [[/\brequire\(\s*['"]([^'"]+)['"]\s*\)/g, 'eager'], [/\bimport\(\s*['"]([^'"]+)['"]\s*\)/g, 'lazy']]) {
      for (const m of text.matchAll(re)) { const to = resolveJsTarget(rel, m[1], fileSet); if (to && to !== rel) edges.push({ to, kind }); }
    }
  } else if (ext === '.py') {
    for (const line of text.split(/\r?\n/)) {
      const m = line.match(/^(\s*)(?:from\s+([.\w]+)\s+import|import\s+([\w.]+))/);
      if (!m) { if (line.trim() && !line.trim().startsWith('#')) logicLines += 1; continue; }
      const raw = m[2] || m[3], dots = raw.match(/^\.+/)?.[0].length || 0;
      const baseDir = dots ? path.posix.normalize(path.posix.join(dir, '../'.repeat(dots - 1))) : '.';
      const stem = path.posix.join(baseDir, raw.slice(dots).replace(/\./g, '/'));
      for (const c of [`${stem}.py`, `${stem}/__init__.py`]) if (fileSet.has(c) && c !== rel) edges.push({ to: c, kind: m[1].length ? 'lazy' : 'eager' });
    }
  } else if (ext === '.go' && goModule) {
    logicLines = 10;
    for (const m of text.matchAll(/"([^"]+)"/g)) if (m[1].startsWith(`${goModule}/`)) {
      for (const t of filesByDir.get(m[1].slice(goModule.length + 1)) || []) if (t !== rel && !TEST_RE.test(t)) edges.push({ to: t, kind: 'eager' });
    }
  } else if (ext === '.rs') {
    logicLines = 10;
    for (const m of text.matchAll(/\b(?:mod|use\s+crate::)([A-Za-z0-9_]+)/g)) {
      for (const c of [path.posix.join(dir, `${m[1]}.rs`), path.posix.join(dir, m[1], 'mod.rs'), `src/${m[1]}.rs`, `src/${m[1]}/mod.rs`]) if (fileSet.has(c) && c !== rel) edges.push({ to: c, kind: 'eager' });
    }
  }
  const dedup = new Map();
  for (const e of edges) if (!dedup.has(e.to) || e.kind === 'eager') dedup.set(e.to, e.kind);
  return { edges: [...dedup.entries()].map(([to, kind]) => ({ to, kind })), reexports, logicLines };
}

function tarjanScc(nodes, edgePairs) {
  const n = nodes.length, idOf = new Map(nodes.map((v, i) => [v, i])), rowPtr = new Uint32Array(n + 1);
  for (const [u, v] of edgePairs) if (idOf.has(u) && idOf.has(v)) rowPtr[idOf.get(u) + 1] += 1;
  for (let i = 1; i <= n; i++) rowPtr[i] += rowPtr[i - 1];
  const cur = rowPtr.slice(0, n), col = new Uint32Array(rowPtr[n]);
  for (const [u, v] of edgePairs) if (idOf.has(u) && idOf.has(v)) col[cur[idOf.get(u)]++] = idOf.get(v);
  const idx = new Uint32Array(n), low = new Uint32Array(n), stack = new Uint32Array(n), frames = new Uint32Array(n), active = new Uint8Array(n);
  let clock = 0, sp = 0, fp = 0;
  const sccs = [], push = (v) => { idx[v] = low[v] = ++clock; cur[v] = rowPtr[v]; active[v] = 1; stack[sp++] = v; frames[fp++] = v; };
  for (let s = 0; s < n; s++) {
    if (idx[s]) continue;
    push(s);
    while (fp > 0) {
      const u = frames[fp - 1];
      if (cur[u] < rowPtr[u + 1]) {
        const w = col[cur[u]++];
        if (!idx[w]) push(w); else if (active[w] && idx[w] < low[u]) low[u] = idx[w];
        continue;
      }
      fp -= 1;
      if (fp > 0 && low[u] < low[frames[fp - 1]]) low[frames[fp - 1]] = low[u];
      if (low[u] === idx[u]) {
        const end = sp;
        while (sp > 0) { const w = stack[--sp]; active[w] = 0; if (w === u) break; }
        if (end - sp > 1) sccs.push(Array.from(stack.subarray(sp, end), (i) => nodes[i]).sort());
      }
    }
  }
  return sccs.sort((a, b) => a[0].localeCompare(b[0]));
}

function parseLayerRules(root) {
  const raw = readTextSafe(path.join(root, '.ai', '02-blackbox-rules.md')) || '';
  const rules = [];
  let active = false;
  for (const line of raw.split(/\r?\n/)) {
    const t = line.trim();
    if (/^#{2,3}\s+Layer\s*&\s*Entrypoint\s+Rules/i.test(t)) { active = true; continue; }
    if (active && /^#{1,3}\s+/.test(t)) break;
    if (!active || !t.startsWith('|')) continue;
    const c = t.slice(1, -1).split('|').map((x) => x.trim());
    if (c.length < 3 || /^layer$/i.test(c[0]) || /^:?-{2,}/.test(c[0])) continue;
    const split = (s) => s.split(',').map((v) => v.trim().replace(/^`|`$/g, '')).filter(Boolean);
    rules.push({ layer: c[0], globs: split(c[1]), allowed: c[2].toLowerCase() === 'none' ? [] : split(c[2]), entrypoint: (c[3] || '').replace(/^`|`$/g, '').trim() || null });
  }
  return rules;
}
export function auditArchitectureSeams(rootInput = process.cwd(), { base = null, ratchetPath = null, failOnDrift = false } = {}) {
  const root = path.resolve(rootInput), files = collectFiles(root), fileSet = new Set(files);
  const filesByDir = new Map(), barrelByDir = new Map();
  for (const f of files) {
    const d = path.posix.dirname(f);
    filesByDir.set(d, [...(filesByDir.get(d) || []), f]);
    if (BARREL_RE.test(path.posix.basename(f))) barrelByDir.set(d, f);
  }
  const goModule = (readTextSafe(path.join(root, 'go.mod')) || '').match(/^module\s+(\S+)/m)?.[1] || null;
  const texts = new Map(), fanIn = new Map(files.map((f) => [f, 0])), fanOut = new Map(files.map((f) => [f, 0]));
  const eagerPairs = [], allPairs = [], raw = [];
  for (const f of files) {
    const text = readTextSafe(path.join(root, f)) || '';
    texts.set(f, text);
    const parsed = parseFileEdges(f, text, fileSet, goModule, filesByDir);
    if (!BARREL_RE.test(path.posix.basename(f)) && !TEST_RE.test(f) && parsed.reexports >= 1 && parsed.logicLines <= 2) {
      raw.push({ rule: 'shallow-wrapper', severity: 'warning', files: [f], detail: `${f} is a shallow pass-through wrapper` });
    }
    for (const e of parsed.edges) {
      allPairs.push([f, e.to]);
      if (e.kind === 'eager') eagerPairs.push([f, e.to]);
      if (!TEST_RE.test(f) && !TEST_RE.test(e.to)) { fanOut.set(f, (fanOut.get(f) || 0) + 1); fanIn.set(e.to, (fanIn.get(e.to) || 0) + 1); }
      const fromDir = path.posix.dirname(f), toDir = path.posix.dirname(e.to), barrel = barrelByDir.get(toDir);
      const priv = /(?:^|\/)(?:internal|private)(?:\/|$)/.test(e.to) && !fromDir.startsWith(toDir.replace(/\/(?:internal|private).*$/, ''));
      if (fromDir !== toDir && (priv || (barrel && e.to !== barrel && !fromDir.startsWith(`${toDir}/`)))) {
        raw.push({ rule: 'internal-leak', severity: 'warning', files: [f, e.to], detail: `${f} bypasses public entrypoint to import ${e.to}` });
      }
    }
  }
  const eagerSccs = tarjanScc(files, eagerPairs), eagerKeys = new Set(eagerSccs.map((c) => c.join('|')));
  for (const c of eagerSccs) raw.push({ rule: 'import-cycle', severity: 'error', files: c, detail: `Eager import cycle: ${c.join(' -> ')}` });
  for (const c of tarjanScc(files, allPairs)) if (!eagerKeys.has(c.join('|'))) raw.push({ rule: 'import-cycle', severity: 'warning', files: c, detail: `Lazy/type cycle: ${c.join(' -> ')}` });
  const prod = files.filter((f) => !TEST_RE.test(f));
  for (const f of prod) {
    const fi = fanIn.get(f) || 0, fo = fanOut.get(f) || 0;
    if (fi >= 5 && fo >= 5) raw.push({ rule: 'hub', severity: 'warning', files: [f], detail: `${f} is a coupling hub (fanIn=${fi}, fanOut=${fo})` });
    if (prod.length >= 6 && fi / prod.length >= 0.45) {
      raw.push({ rule: fo === 0 ? 'concentration-leaf' : 'concentration', severity: fo === 0 ? 'info' : 'warning', files: [f], detail: fo === 0 ? `${f} is a zero-dep shared leaf (fanIn=${fi})` : `${f} concentrates ${fi}/${prod.length} callers (fanOut=${fo})` });
    }
  }
  const rules = parseLayerRules(root);
  let layerRulesStatus = rules.length ? 'clean' : 'unchecked';
  if (rules.length) {
    const layerOf = (f) => rules.find((r) => matchesAny(f, r.globs)) || null;
    for (const [u, v] of allPairs) {
      const lu = layerOf(u), lv = layerOf(v);
      if (lu && lv && lu.layer !== lv.layer && (!lu.allowed.includes(lv.layer) || (lv.entrypoint && v !== lv.entrypoint))) {
        layerRulesStatus = 'violated';
        raw.push({ rule: 'layer-boundary', severity: 'error', files: [u, v], detail: `Layer "${lu.layer}" (${u}) cannot import "${lv.layer}" (${v})` });
      }
    }
  }

  const driftEdges = [];
  if (base) {
    for (const [u, v] of allPairs) {
      if (path.posix.dirname(u) === path.posix.dirname(v)) continue;
      const prev = runGit(root, ['show', `${base}:${u}`]);
      const prevEdges = prev.ok ? parseFileEdges(u, prev.stdout, fileSet, goModule, filesByDir).edges : [];
      if (!prevEdges.some((e) => e.to === v)) driftEdges.push({ from: u, to: v });
    }
    if (failOnDrift) for (const d of driftEdges) raw.push({ rule: 'architecture-drift', severity: 'error', files: [d.from, d.to], detail: `New cross-dir edge ${d.from} -> ${d.to}` });
  }

  const log = runGit(root, ['log', '-n', '150', '--name-only', '--pretty=format:']), churnMap = new Map();
  if (log.ok) for (const l of log.stdout.split(/\r?\n/).filter((x) => fileSet.has(x.trim()))) churnMap.set(l.trim(), (churnMap.get(l.trim()) || 0) + 1);
  const churnHotspots = [...churnMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([file, commits]) => ({ file, commits }));
  const allowedIds = new Set(ratchetPath && fs.existsSync(ratchetPath) ? (JSON.parse(fs.readFileSync(ratchetPath, 'utf8')).allowedIds || []) : []);
  const findings = { errors: [], warnings: [], info: [] };
  let ratcheted = 0;
  for (const item of raw) {
    const id = `SEAM-${sha256(`${item.rule}:${item.files.join(',')}`).slice(0, 12)}`;
    if (allowedIds.has(id)) { ratcheted += 1; continue; }
    const evidenceDigest = sha256(item.files.map((f) => `${f}:${sha256(texts.get(f) || '')}`).join('|'));
    findings[item.severity === 'error' ? 'errors' : item.severity === 'warning' ? 'warnings' : 'info'].push({ id, ...item, churn: Math.max(0, ...item.files.map((f) => churnMap.get(f) || 0)), evidenceDigest });
  }
  const summary = { errors: findings.errors.length, warnings: findings.warnings.length, info: findings.info.length, ratcheted };
  return { ok: summary.errors === 0, root: toPosix(root), filesAnalyzed: files.length, edgesCount: allPairs.length, layerRulesStatus, churnHotspots, driftEdges, summary, findings };
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const argv = process.argv.slice(2);
  let ws = '.', base = null, ratchetPath = null, failOnDrift = false, strict = false, asJson = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--base') base = argv[++i]; else if (a === '--ratchet') ratchetPath = path.resolve(argv[++i]);
    else if (a === '--fail-on-drift') failOnDrift = true; else if (a === '--strict') strict = true; else if (a === '--json') asJson = true;
    else if (!a.startsWith('-')) ws = a; else throw new Error(`Unknown flag: ${a}`);
  }
  const res = auditArchitectureSeams(ws, { base, ratchetPath, failOnDrift });
  console.log(asJson ? JSON.stringify(res, null, 2) : `Seam audit: files=${res.filesAnalyzed} edges=${res.edgesCount} layers=${res.layerRulesStatus} errors=${res.summary.errors} warnings=${res.summary.warnings} info=${res.summary.info}`);
  if (res.summary.errors > 0 || (strict && res.summary.warnings > 0)) process.exit(1);
}
