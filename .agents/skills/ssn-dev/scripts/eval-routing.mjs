#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SolidStateNetwork
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { readTextSafe } from '../../../lib/ssn-fs.mjs';
import { parseFrontmatterStrict } from '../../../lib/ssn-parsers.mjs';

const DIM = 2048;
const RRF_K = 60;
const BM25_K1 = 1.5;
const BM25_B = 0.75;
const WEIGHTS = { name: 3.0, description: 2.2, headings: 1.4, body: 0.7 };
const STOP = new Set(['a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'in', 'is', 'it', 'of', 'on', 'or', 'that', 'the', 'this', 'to', 'use', 'when', 'with']);

export const DEFAULT_CORPUS = [
  { expected: 'ssn-dev', prompt: 'Map the repository topology and run TDD red-green-refactor with diff blast-radius review' },
  { expected: 'ssn-dev', prompt: 'Check git worktree merge-tree conflicts and plan an L2 multi-file brownfield onboarding refactor' },
  { expected: 'ssn-ship', prompt: 'Poll GitHub CheckRun and StatusContext checks then squash merge PR 42 and delete branch' },
  { expected: 'ssn-ship', prompt: 'Rebase feature branch, open pull request, wait for CI with bounded retries, and ship' },
  { expected: 'ssn-security', prompt: 'Audit package lockfile dependencies and GitHub Actions pull_request_target workflow pinning' },
  { expected: 'ssn-security', prompt: 'Review authentication input validation, cryptography hygiene, and property-based security tests' },
  { expected: 'ssn-docs', prompt: 'Rewrite README.md for this CLI tool repository archetype with verified commands and plain English' },
  { expected: 'ssn-docs', prompt: 'Sync README documentation flags against the repo and remove hype copy' },
  { expected: 'ssn-design', prompt: 'Author a 17-section DESIGN.md v2 visual token specification with L1-L4 color tiers and typography scale' },
  { expected: 'ssn-design', prompt: 'Validate spacing, radius, elevation tokens, contrast, and clean UI copy rules in DESIGN.md' },
  { expected: 'ssn-ux', prompt: 'Generate a 12-section UX.md v1 structural spec with route graph and 4-state view matrix' },
  { expected: 'ssn-ux', prompt: 'Validate loading empty error populated view states and responsive breakpoint reflow in UX.md' },
  { expected: 'ssn-motion', prompt: 'Compute damped harmonic spring physics tokens for CSS linear() and SwiftUI with prefers-reduced-motion' },
  { expected: 'ssn-motion', prompt: 'Add retargetable Web Animations stagger transitions and Framer spring presets' },
  { expected: 'ssn-canvas', prompt: 'Start the offline loopback annotation server to review HTML mockups with Shadow-DOM comments' },
  { expected: 'ssn-canvas', prompt: 'Await human verdict on a UX.md preview canvas over localhost SSE live reload' },
  { expected: 'ssn-visual-audit', prompt: 'Run headless Chrome CDP visual layout audit, WCAG contrast ratio check, and technical SEO snapshot' },
  { expected: 'ssn-visual-audit', prompt: 'Capture multi-viewport screenshots and render a 2x showcase card without Playwright' },
  { expected: 'ssn-product', prompt: 'Compute SaaS cohort LTV to CAC payback unit economics, stress shocks, and empirical Van Westendorp pricing' },
  { expected: 'ssn-product', prompt: 'Validate pre-code venture thesis viability, churn margins, and falsification kill threshold' },
  { expected: 'ssn-pentest', prompt: 'Execute authorized RoE scope-locked security check in hardened sandbox with baseline-vs-proof SHA-256 evidence chain' },
  { expected: 'ssn-pentest', prompt: 'Score verified findings with CVSS 4.0 vectors and compile SARIF 2.1.0 security assessment report' },
];

const tokenize = (text) => String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(' ').filter((t) => t.length >= 2 && !STOP.has(t));
function fnv1a32(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i += 1) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

function embedCharNgrams(text) {
  const vec = new Float64Array(DIM);
  const norm = ` ${String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `;
  for (const n of [3, 4]) {
    for (let i = 0; i <= norm.length - n; i += 1) {
      const gram = norm.slice(i, i + n);
      if (gram.trim().length < 2) continue;
      const h = fnv1a32(gram);
      vec[h % DIM] += (h & 1) ? 1 : -1;
    }
  }
  let mag = 0;
  for (let i = 0; i < DIM; i += 1) mag += vec[i] * vec[i];
  const inv = mag > 0 ? 1 / Math.sqrt(mag) : 0;
  if (inv > 0) for (let i = 0; i < DIM; i += 1) vec[i] *= inv;
  return vec;
}

function cosine(a, b) {
  let sum = 0;
  for (let i = 0; i < DIM; i += 1) sum += a[i] * b[i];
  return sum;
}

function countMap(tokens) {
  const m = new Map();
  for (const t of tokens) m.set(t, (m.get(t) || 0) + 1);
  return m;
}

export function buildSkillIndex(skillsDirInput = '.agents/skills') {
  const skillsDir = path.resolve(skillsDirInput);
  if (!fs.existsSync(skillsDir)) throw new Error(`Skills directory not found: ${skillsDir}`);
  const entries = fs.readdirSync(skillsDir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && e.name.startsWith('ssn-'))
    .sort((a, b) => a.name.localeCompare(b.name));
  const docs = [];
  for (const entry of entries) {
    const skillFile = path.join(skillsDir, entry.name, 'SKILL.md');
    if (!fs.existsSync(skillFile)) continue;
    const raw = readTextSafe(skillFile, { maxBytes: 256 * 1024 }) || '';
    const parsed = parseFrontmatterStrict(raw);
    const name = (parsed.data && typeof parsed.data.name === 'string') ? parsed.data.name : entry.name;
    const description = (parsed.data && typeof parsed.data.description === 'string') ? parsed.data.description : '';
    const headings = parsed.body.split('\n').filter((l) => /^#{1,4}\s/.test(l)).join(' ');
    const f = { name: tokenize(`${name} ${name.replace(/-/g, ' ')}`), description: tokenize(description), headings: tokenize(headings), body: tokenize(parsed.body) };
    docs.push({
      name,
      description,
      fieldCounts: { name: countMap(f.name), description: countMap(f.description), headings: countMap(f.headings), body: countMap(f.body) },
      fieldLens: { name: Math.max(1, f.name.length), description: Math.max(1, f.description.length), headings: Math.max(1, f.headings.length), body: Math.max(1, f.body.length) },
      vec: embedCharNgrams(`${name} ${name.replace(/-/g, ' ')} ${description} ${headings}`),
    });
  }
  const avgLens = {};
  const df = new Map();
  for (const k of Object.keys(WEIGHTS)) avgLens[k] = docs.length > 0 ? docs.reduce((a, d) => a + d.fieldLens[k], 0) / docs.length : 1;
  for (const d of docs) {
    const seen = new Set();
    for (const k of Object.keys(WEIGHTS)) for (const term of d.fieldCounts[k].keys()) seen.add(term);
    for (const term of seen) df.set(term, (df.get(term) || 0) + 1);
  }
  return { docs, avgLens, df, skillsDir };
}

function scoreBm25f(index, queryTokens) {
  const N = index.docs.length;
  return index.docs.map((doc) => {
    let score = 0;
    for (const term of queryTokens) {
      const termDf = index.df.get(term) || 0;
      if (termDf === 0) continue;
      const idf = Math.log(1 + (N - termDf + 0.5) / (termDf + 0.5));
      let tfNorm = 0;
      for (const [f, w] of Object.entries(WEIGHTS)) {
        const tf = doc.fieldCounts[f].get(term) || 0;
        if (tf > 0) tfNorm += w * (tf / (1 - BM25_B + BM25_B * (doc.fieldLens[f] / index.avgLens[f])));
      }
      if (tfNorm > 0) score += idf * ((tfNorm * (BM25_K1 + 1)) / (tfNorm + BM25_K1));
    }
    return { name: doc.name, score };
  });
}

function rankBy(items) {
  const sorted = [...items].sort((a, b) => (b.score - a.score) || a.name.localeCompare(b.name));
  const ranks = new Map();
  sorted.forEach((item, i) => ranks.set(item.name, i + 1));
  return { sorted, ranks };
}

export function evaluateRouting(indexOrDir, corpus = DEFAULT_CORPUS, opts = {}) {
  const index = typeof indexOrDir === 'string' ? buildSkillIndex(indexOrDir) : indexOrDir;
  const minTop1 = typeof opts.minTop1 === 'number' ? opts.minTop1 : 0.85;
  const available = new Set(index.docs.map((d) => d.name));
  const results = [];
  let correct = 0, wrongLoads = 0, skipped = 0;
  for (const item of corpus) {
    if (!available.has(item.expected)) { skipped += 1; results.push({ expected: item.expected, predicted: null, skipped: true, prompt: item.prompt }); continue; }
    const bm25 = rankBy(scoreBm25f(index, tokenize(item.prompt)));
    const qVec = embedCharNgrams(item.prompt);
    const vec = rankBy(index.docs.map((d) => ({ name: d.name, score: cosine(qVec, d.vec) })));
    const fused = index.docs.map((d) => ({ name: d.name, score: (1 / (RRF_K + bm25.ranks.get(d.name))) + (1 / (RRF_K + vec.ranks.get(d.name))) }))
      .sort((a, b) => (b.score - a.score) || a.name.localeCompare(b.name));
    const predicted = fused[0] ? fused[0].name : null;
    const hit = predicted === item.expected;
    if (hit) correct += 1; else wrongLoads += 1;
    results.push({ expected: item.expected, predicted, hit, score: fused[0] ? Number(fused[0].score.toFixed(6)) : 0, runnerUp: fused[1] ? fused[1].name : null, prompt: item.prompt });
  }
  const evaluated = correct + wrongLoads;
  const top1 = evaluated > 0 ? correct / evaluated : 0;
  return { ok: evaluated > 0 && wrongLoads === 0 && top1 >= minTop1, skillsIndexed: index.docs.length, evaluated, skipped, correct, wrongLoads, top1, minTop1, results };
}

function main() {
  let skillsDir = '.agents/skills', corpusPath = null, json = false, minTop1 = 0.85;
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--json') json = true;
    else if (a === '--corpus') corpusPath = argv[++i];
    else if (a === '--min-top1') minTop1 = Number(argv[++i]);
    else if (!a.startsWith('-')) skillsDir = a;
    else throw new Error(`Unknown flag: ${a}`);
  }
  const corpus = corpusPath ? JSON.parse(readTextSafe(corpusPath, { maxBytes: 1024 * 1024 })) : DEFAULT_CORPUS;
  const report = evaluateRouting(skillsDir, corpus, { minTop1 });
  if (json) console.log(JSON.stringify(report, null, 2));
  else {
    console.log(`Routing eval: ${report.correct}/${report.evaluated} top1=${report.top1.toFixed(3)} wrongLoads=${report.wrongLoads} skipped=${report.skipped} skills=${report.skillsIndexed}`);
    for (const r of report.results.filter((x) => !x.hit && !x.skipped)) console.log(`  MISS expected=${r.expected} predicted=${r.predicted} prompt="${r.prompt}"`);
  }
  if (!report.ok) process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try { main(); } catch (err) { console.error(`eval-routing error: ${err.message}`); process.exit(1); }
}
