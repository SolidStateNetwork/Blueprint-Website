// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SolidStateNetwork
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const INSTALL_STATE_REL_PATH = '.agents/install-state.json';
export const INSTALL_STATE_SCHEMA = 'ssn.install-state.v1';

const PROTECTED_DIRS = ['.agents/lib', '.agents/mcp', '.agents/hooks', '.agents/agents', '.agents/stacks', '.agents/roles', '.agents/skills', '.ai'];
const PROTECTED_FILES = new Set([
  '.agents/hooks.json', 'AGENTS.md', 'CLAUDE.md', 'GEMINI.md', 'opencode.json',
  '.mcp.json', '.cursor/mcp.json', '.vscode/mcp.json', '.github/copilot-instructions.md',
  '.cursor/rules/ssn-governance.mdc', '.cursor/rules/ssn-craft.mdc',
  'init-project.mjs', 'verify-governance.mjs', 'README.md', 'LICENSE',
]);
const PRUNABLE_GENERATED_DIRS = [
  '.claude/agents', '.claude/rules', '.claude', '.codex/agents', '.codex',
  '.opencode/agents', '.opencode/plugins', '.opencode', '.agents/rules',
  '.cursor/agents', '.github/agents', '.github/instructions',
];

export function sha256Text(str) {
  return crypto.createHash('sha256').update(String(str), 'utf8').digest('hex');
}

export function normalizeRelPath(relPath) {
  const norm = String(relPath || '').replace(/\\/g, '/').replace(/^(?:\.\/)+/, '').trim();
  const parts = norm.split('/');
  if (!norm || norm.startsWith('/') || /^[A-Za-z]:/.test(norm) || norm.includes('\0') || parts.some((p) => !p || p === '.' || p === '..')) {
    throw new Error(`Invalid repository-relative path: ${relPath}`);
  }
  return norm;
}

export function isProtectedRepoPath(relPath) {
  const norm = normalizeRelPath(relPath);
  return PROTECTED_FILES.has(norm) || PROTECTED_DIRS.some((dir) => norm === dir || norm.startsWith(`${dir}/`));
}

function assertNoSymlinkChain(rootDir, normRel) {
  let cursor = path.resolve(rootDir);
  for (const segment of normRel.split('/')) {
    cursor = path.join(cursor, segment);
    try {
      if (fs.lstatSync(cursor).isSymbolicLink()) throw new Error(`Refusing symbolic link path: ${normRel}`);
    } catch (err) {
      if (err.code === 'ENOENT') break;
      throw err;
    }
  }
  return path.join(path.resolve(rootDir), ...normRel.split('/'));
}

function lookupPrevEntry(prevReceiptMap, normRel) {
  if (!prevReceiptMap) return null;
  const raw = prevReceiptMap instanceof Map
    ? prevReceiptMap.get(normRel)
    : Array.isArray(prevReceiptMap)
      ? prevReceiptMap.find((item) => item?.path === normRel)
      : Array.isArray(prevReceiptMap.files)
        ? prevReceiptMap.files.find((item) => item?.path === normRel)
        : prevReceiptMap[normRel];
  if (!raw) return null;
  return typeof raw === 'string' ? { path: normRel, sha256: raw, ownership: 'managed' } : raw;
}

export function readInstallState(root = process.cwd()) {
  const fullPath = assertNoSymlinkChain(root, INSTALL_STATE_REL_PATH);
  if (!fs.existsSync(fullPath)) return null;
  const parsed = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
  if (!parsed || typeof parsed !== 'object' || parsed.schemaVersion !== INSTALL_STATE_SCHEMA || !Array.isArray(parsed.files)) {
    throw new Error(`Malformed install receipt at ${INSTALL_STATE_REL_PATH}`);
  }
  return parsed;
}

export function writeInstallState(root, state) {
  const fullPath = assertNoSymlinkChain(root, INSTALL_STATE_REL_PATH);
  const files = [...(state.files || [])]
    .map((e) => ({ path: normalizeRelPath(e.path), sha256: String(e.sha256), ownership: e.ownership || 'managed' }))
    .sort((a, b) => a.path.localeCompare(b.path));
  const payload = {
    schemaVersion: INSTALL_STATE_SCHEMA,
    updatedAt: state.updatedAt || new Date().toISOString(),
    harnesses: [...(state.harnesses || [])],
    stacks: [...(state.stacks || [])],
    roles: [...(state.roles || ['developer'])],
    files,
  };
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  return payload;
}

export function writeManagedFile(root, relPath, content, prevReceiptMap, { force = false, ownership = 'managed' } = {}) {
  const normRel = normalizeRelPath(relPath);
  if (isProtectedRepoPath(normRel)) throw new Error(`Refusing to overwrite protected SSN source path: ${normRel}`);
  const fullPath = assertNoSymlinkChain(root, normRel);
  const nextHash = sha256Text(content);
  const prev = lookupPrevEntry(prevReceiptMap, normRel);

  if (!fs.existsSync(fullPath)) {
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, content, 'utf8');
    return { written: true, skipped: false, status: 'created', path: normRel, sha256: nextHash, ownership };
  }
  const currentHash = sha256Text(fs.readFileSync(fullPath, 'utf8'));
  if (!force && (!prev || prev.sha256 !== currentHash)) {
    return { written: false, skipped: true, status: prev ? 'skipped-user-edited' : 'skipped-user-file', path: normRel, sha256: currentHash };
  }
  if (currentHash === nextHash) {
    return { written: false, skipped: false, status: 'unchanged', path: normRel, sha256: nextHash, ownership: prev?.ownership || ownership };
  }
  fs.writeFileSync(fullPath, content, 'utf8');
  return { written: true, skipped: false, status: prev ? 'updated' : 'forced', path: normRel, sha256: nextHash, ownership: prev?.ownership || ownership };
}

export function checkManagedDrift(root = process.cwd()) {
  const state = readInstallState(root);
  if (!state) return { ok: true, drifted: [], missing: [] };
  const drifted = [];
  const missing = [];
  for (const entry of state.files) {
    const normRel = normalizeRelPath(entry.path);
    const fullPath = path.join(path.resolve(root), ...normRel.split('/'));
    let stat;
    try { stat = fs.lstatSync(fullPath); } catch { missing.push(normRel); continue; }
    if (stat.isSymbolicLink() || !stat.isFile() || sha256Text(fs.readFileSync(fullPath, 'utf8')) !== entry.sha256) {
      drifted.push(normRel);
    }
  }
  return { ok: drifted.length === 0 && missing.length === 0, drifted, missing };
}

function stripSsnClaudeHooks(fullPath) {
  const parsed = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
  if (parsed?.hooks && typeof parsed.hooks === 'object') {
    for (const [event, groups] of Object.entries(parsed.hooks)) {
      if (!Array.isArray(groups)) continue;
      const kept = groups.filter((g) => !Array.isArray(g?.hooks) || !g.hooks.some((h) => /\.agents\/hooks\/ssn-/.test(String(h?.command || ''))));
      if (kept.length > 0) parsed.hooks[event] = kept;
      else delete parsed.hooks[event];
    }
    if (Object.keys(parsed.hooks).length === 0) delete parsed.hooks;
  }
  if (Object.keys(parsed).length === 0) { fs.rmSync(fullPath, { force: true }); return true; }
  fs.writeFileSync(fullPath, `${JSON.stringify(parsed, null, 2)}\n`, 'utf8');
  return false;
}

export function cleanManagedFiles(root = process.cwd(), { force = false } = {}) {
  const state = readInstallState(root);
  if (!state) return [];
  const removed = [];
  const retained = [];
  for (const entry of state.files) {
    const normRel = normalizeRelPath(entry.path);
    if (isProtectedRepoPath(normRel)) continue;
    let fullPath;
    try { fullPath = assertNoSymlinkChain(root, normRel); } catch { continue; }
    if (!fs.existsSync(fullPath)) continue;
    if (!force && sha256Text(fs.readFileSync(fullPath, 'utf8')) !== entry.sha256) { retained.push(entry); continue; }
    if (entry.ownership === 'merged-claude-settings') {
      if (stripSsnClaudeHooks(fullPath)) removed.push(normRel);
    } else {
      fs.rmSync(fullPath, { force: true });
      removed.push(normRel);
    }
  }
  for (const relDir of PRUNABLE_GENERATED_DIRS) {
    const dirPath = path.join(path.resolve(root), ...relDir.split('/'));
    try {
      if (fs.existsSync(dirPath) && !fs.lstatSync(dirPath).isSymbolicLink() && fs.readdirSync(dirPath).length === 0) fs.rmdirSync(dirPath);
    } catch { /* keep non-empty directory */ }
  }
  const statePath = assertNoSymlinkChain(root, INSTALL_STATE_REL_PATH);
  if (retained.length > 0) writeInstallState(root, { ...state, updatedAt: new Date().toISOString(), files: retained });
  else if (fs.existsSync(statePath)) fs.rmSync(statePath, { force: true });
  return removed;
}
