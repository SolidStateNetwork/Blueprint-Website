// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SolidStateNetwork

import fs from 'node:fs';
import path from 'node:path';
import { parseFrontmatterStrict } from './ssn-parsers.mjs';

export const SUPPORTED_ROLES = Object.freeze(['developer', 'architect', 'founder', 'pentest']);

const ROLE_ALIASES = Object.freeze({
  dev: 'developer', developer: 'developer',
  arch: 'architect', architect: 'architect',
  founder: 'founder', product: 'founder',
  pentest: 'pentest', secops: 'pentest', appsec: 'pentest',
});
const ROE_ARRAY_KEYS = ['allowed_hosts', 'allowed_cidrs', 'allowed_ports', 'allowed_methods'];

export const ROLE_METADATA = Object.freeze({
  developer: Object.freeze({ id: 'developer', contractPath: null, templatePath: null, createOnly: false, requiredHeadings: Object.freeze([]) }),
  architect: Object.freeze({
    id: 'architect', contractPath: '.ai/06-domain-glossary.md', templatePath: '.agents/roles/architect.md', createOnly: false,
    requiredHeadings: Object.freeze([
      '1. Bounded Contexts & Ownership', '2. Canonical Domain Terms & Avoided Synonyms',
      '3. Layer & Entrypoint Seam Rules', '4. Rejected-Scope & Non-Goals Ledger',
    ]),
  }),
  founder: Object.freeze({
    id: 'founder', contractPath: '.ai/06-venture-thesis.md', templatePath: '.agents/roles/founder.md', createOnly: false,
    requiredHeadings: Object.freeze([
      '1. Problem & Non-Consumption Baseline', '2. Beachhead Segment & Switching Triggers',
      '3. Evidence-Linked Alternatives & Defensible Gap', '4. Pricing & Unit-Economics Bounds',
      '5. Distribution & Copycat Moat', '6. Explicit v1 Do-Not-Build Scope Cuts',
      '7. Pre-Build Falsification Experiment & Numeric Kill Threshold',
    ]),
  }),
  pentest: Object.freeze({
    id: 'pentest', contractPath: '.ai/06-roe-scope.md', templatePath: '.agents/roles/pentest.md', createOnly: true,
    requiredHeadings: Object.freeze([
      '1. Authorization & Engagement Window', '2. In-Scope Targets & Allowed Methods',
      '3. Out-of-Scope & Forbidden Boundaries', '4. Differential Evidence & Verification Rules',
    ]),
  }),
});

export function normalizeRoles(input = ['developer']) {
  const rawList = Array.isArray(input) ? input : String(input ?? 'developer').split(',');
  const tokens = rawList.map((item) => String(item).trim().toLowerCase()).filter(Boolean);
  if (tokens.length === 0) return ['developer'];
  if (tokens.includes('all') || tokens.includes('*')) return [...SUPPORTED_ROLES];
  const selected = new Set();
  for (const token of tokens) {
    const mapped = ROLE_ALIASES[token];
    if (!mapped) throw new Error(`Unsupported role "${token}". Expected one of: ${SUPPORTED_ROLES.join(', ')}`);
    selected.add(mapped);
  }
  return SUPPORTED_ROLES.filter((role) => selected.has(role));
}

function assertSafePath(rootDir, relPath) {
  let cursor = path.resolve(rootDir);
  for (const segment of relPath.split('/')) {
    cursor = path.join(cursor, segment);
    try {
      if (fs.lstatSync(cursor).isSymbolicLink()) throw new Error(`Refusing symbolic link path: ${relPath}`);
    } catch (err) {
      if (err.code === 'ENOENT') break;
      throw err;
    }
  }
  return path.join(path.resolve(rootDir), ...relPath.split('/'));
}

function readNoFollow(fullPath, relLabel) {
  const st = fs.lstatSync(fullPath);
  if (st.isSymbolicLink() || !st.isFile()) throw new Error(`Refusing non-regular or symbolic link file: ${relLabel}`);
  const fd = fs.openSync(fullPath, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0));
  try { return fs.readFileSync(fd, 'utf8'); } finally { fs.closeSync(fd); }
}

function writeExclusiveOrForce(fullPath, content, { allowOverwrite = false } = {}) {
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  const noFollow = fs.constants.O_NOFOLLOW || 0;
  try {
    const fd = fs.openSync(fullPath, fs.constants.O_CREAT | fs.constants.O_EXCL | fs.constants.O_WRONLY | noFollow, 0o644);
    try { fs.writeFileSync(fd, content, 'utf8'); } finally { fs.closeSync(fd); }
    return 'created';
  } catch (err) {
    if (err.code !== 'EEXIST') throw err;
    if (fs.lstatSync(fullPath).isSymbolicLink()) throw new Error(`Refusing symbolic link target: ${fullPath}`);
    if (!allowOverwrite) return 'skipped';
    const fd = fs.openSync(fullPath, fs.constants.O_TRUNC | fs.constants.O_WRONLY | noFollow, 0o644);
    try { fs.writeFileSync(fd, content, 'utf8'); } finally { fs.closeSync(fd); }
    return 'updated';
  }
}

export function applyRoles(root = process.cwd(), rolesInput = ['developer'], { force = false } = {}) {
  const projectRoot = path.resolve(root);
  const roles = normalizeRoles(rolesInput);
  const created = [], updated = [], skipped = [];

  for (const role of roles) {
    const meta = ROLE_METADATA[role];
    if (!meta?.contractPath || !meta.templatePath) continue;
    const srcFull = assertSafePath(projectRoot, meta.templatePath);
    if (!fs.existsSync(srcFull)) throw new Error(`Missing role template: ${meta.templatePath}`);
    const template = readNoFollow(srcFull, meta.templatePath);
    const dstFull = assertSafePath(projectRoot, meta.contractPath);
    const outcome = writeExclusiveOrForce(dstFull, template, { allowOverwrite: Boolean(force) && !meta.createOnly });
    if (outcome === 'created') created.push(meta.contractPath);
    else if (outcome === 'updated') updated.push(meta.contractPath);
    else skipped.push(meta.contractPath);
  }
  return { roles, created, updated, skipped };
}

function validateRoeFrontmatter(data, relPath, errors) {
  if (typeof data.engagement_id !== 'string' || !data.engagement_id.trim()) errors.push(`${relPath}: missing non-empty engagement_id`);
  for (const tsKey of ['not_before_utc', 'not_after_utc']) {
    const raw = String(data[tsKey] ?? '').trim();
    if (!raw || Number.isNaN(Date.parse(raw))) errors.push(`${relPath}: invalid ISO-8601 UTC timestamp in ${tsKey}`);
  }
  for (const arrKey of ROE_ARRAY_KEYS) if (!Array.isArray(data[arrKey])) errors.push(`${relPath}: ${arrKey} must be a YAML array`);
  const rps = Number(data.max_rps);
  if (data.max_rps === '' || data.max_rps === undefined || !Number.isFinite(rps) || rps <= 0) errors.push(`${relPath}: max_rps must be a positive number`);
}

export function validateRoleContracts(root = process.cwd()) {
  const projectRoot = path.resolve(root);
  const checked = [], errors = [], warnings = [];

  for (const role of SUPPORTED_ROLES) {
    const meta = ROLE_METADATA[role];
    if (!meta.contractPath) continue;
    const relPath = meta.contractPath;
    let fullPath;
    try { fullPath = assertSafePath(projectRoot, relPath); } catch (err) { errors.push(err.message); continue; }
    if (!fs.existsSync(fullPath)) continue;
    checked.push(relPath);
    let raw;
    try { raw = readNoFollow(fullPath, relPath); } catch (err) { errors.push(err.message); continue; }
    const parsed = parseFrontmatterStrict(raw);
    if (!parsed.ok) { parsed.errors.forEach((e) => errors.push(`${relPath}: ${e}`)); continue; }
    if (role === 'pentest') validateRoeFrontmatter(parsed.data, relPath, errors);
    const headings = new Set([...parsed.body.matchAll(/^##\s+(.+?)\s*$/gm)].map((m) => m[1].trim()));
    for (const req of meta.requiredHeadings) if (!headings.has(req)) errors.push(`${relPath}: missing required section "## ${req}"`);
  }
  return { ok: errors.length === 0, checked, errors, warnings };
}
