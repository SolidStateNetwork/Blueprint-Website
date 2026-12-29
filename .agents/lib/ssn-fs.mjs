// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SolidStateNetwork

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

export const IGNORED_DIRS = new Set([
  '.git', 'node_modules', 'vendor', 'dist', 'build', 'target', 'out',
  'coverage', '.venv', '__pycache__', 'shots', '.agents', '.claude',
  '.cursor', '.gemini', '.opencode', '.codex', '.cline', '.qoder', '.ai',
]);

const GIT_ENV_SCRUB = [
  'GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_OBJECT_DIRECTORY',
  'GIT_ALTERNATE_OBJECT_DIRECTORIES', 'GIT_COMMON_DIR', 'GIT_PREFIX',
];

const PROFILE_FIELD_MAP = new Map([
  ['quick-test', 'quickTest'],
  ['full-test', 'fullTest'],
  ['merge-gate', 'mergeGate'],
  ['high-risk', 'highRisk'],
  ['do-not-edit', 'doNotEdit'],
  ['heavy-build', 'heavyBuild'],
  ['file-limit', 'fileLimit'],
]);

const GLOB_PROFILE_FIELDS = new Set(['highRisk', 'doNotEdit', 'heavyBuild']);

export function hermeticGitEnv(extraEnv = {}) {
  const env = { ...process.env, GIT_TERMINAL_PROMPT: '0' };
  for (const key of GIT_ENV_SCRUB) delete env[key];
  return { ...env, ...extraEnv };
}

export function runGit(cwd, args, { input, encoding = 'utf8', maxBuffer = 16 * 1024 * 1024, extraEnv } = {}) {
  try {
    const stdout = execFileSync('git', ['-c', 'core.quotePath=false', ...args], {
      cwd,
      input,
      encoding,
      maxBuffer,
      env: hermeticGitEnv(extraEnv),
      stdio: [input !== undefined ? 'pipe' : 'ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });
    return { ok: true, stdout, stderr: '', status: 0 };
  } catch (err) {
    const decode = (val) => {
      if (val == null) return encoding ? '' : Buffer.alloc(0);
      if (!encoding || encoding === 'buffer') return Buffer.isBuffer(val) ? val : Buffer.from(String(val));
      return Buffer.isBuffer(val) ? val.toString(encoding) : String(val);
    };
    return {
      ok: false,
      stdout: decode(err?.stdout),
      stderr: err?.stderr ? String(err.stderr) : String(err?.message || err),
      status: typeof err?.status === 'number' ? err.status : 1,
    };
  }
}

export function globToRegex(glob) {
  let norm = String(glob || '').trim().replace(/\\/g, '/').replace(/^\.\//, '');
  if (norm.endsWith('/')) norm += '**';
  let out = '^';
  for (let i = 0; i < norm.length; ) {
    if (norm.startsWith('**/', i)) { out += '(?:.*/)?'; i += 3; }
    else if (norm.startsWith('**', i)) { out += '.*'; i += 2; }
    else if (norm[i] === '*') { out += '[^/]*'; i += 1; }
    else if (norm[i] === '?') { out += '[^/]'; i += 1; }
    else { out += norm[i].replace(/[.+^${}()|[\]\\]/g, '\\$&'); i += 1; }
  }
  return new RegExp(`${out}$`);
}

export function matchesAny(relPath, globs) {
  const norm = String(relPath || '').replace(/\\/g, '/').replace(/^\.\//, '');
  if (!norm || !globs) return false;
  for (const raw of globs) {
    const clean = String(raw || '').trim();
    if (!clean) continue;
    if (norm === clean.replace(/\\/g, '/').replace(/^\.\//, '') || globToRegex(clean).test(norm)) {
      return true;
    }
  }
  return false;
}

export function countTextLines(text) {
  if (typeof text !== 'string' || text.length === 0) return 0;
  return text.split(/\r?\n/).length;
}

export function readTextSafe(filePath, { maxBytes = 4 * 1024 * 1024, rejectSymlink = false } = {}) {
  let fd;
  try {
    const st = fs.lstatSync(filePath);
    if (st.isSymbolicLink()) return rejectSymlink ? null : readTextSafe(fs.realpathSync(filePath), { maxBytes, rejectSymlink: true });
    if (!st.isFile() || st.size > maxBytes) return null;
    const flags = fs.constants.O_RDONLY | (rejectSymlink ? (fs.constants.O_NOFOLLOW || 0) : 0);
    fd = fs.openSync(filePath, flags);
    const buf = fs.readFileSync(fd);
    if (buf.subarray(0, 8192).includes(0)) return null;
    return buf.toString('utf8');
  } catch {
    return null;
  } finally {
    if (fd !== undefined) { try { fs.closeSync(fd); } catch { /* already closed */ } }
  }
}

export function countLines(filePath) {
  const text = readTextSafe(filePath);
  return text === null ? 0 : countTextLines(text);
}

export function loadDevProfile(root) {
  const text = readTextSafe(path.join(path.resolve(root), 'AGENTS.md'));
  if (!text) return null;
  const lines = text.split(/\r?\n/);
  let sectionDepth = 0;
  let startLine = 0;
  let inFence = false;
  const profile = {};

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*(?:```|~~~)/.test(line)) { inFence = !inFence; continue; }
    if (inFence) continue;
    const heading = line.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/);
    if (heading) {
      const depth = heading[1].length;
      if (startLine && depth <= sectionDepth) break;
      const lower = heading[2].toLowerCase();
      if (!startLine && (lower.includes('dev profile') || lower.includes('ssn-dev'))) {
        sectionDepth = depth;
        startLine = i + 1;
      }
      continue;
    }
    if (!startLine) continue;
    const bullet = line.match(/^\s*[-*+]\s+([^:]+?)\s*:\s*(.*)$/);
    if (!bullet) continue;
    const mapped = PROFILE_FIELD_MAP.get(bullet[1].replace(/[*`_]/g, '').trim().toLowerCase());
    if (!mapped) continue;
    const rhs = bullet[2].trim();
    const ticks = [...rhs.matchAll(/`([^`]+)`/g)].map((m) => m[1].trim()).filter(Boolean);
    const items = ticks.length
      ? ticks
      : GLOB_PROFILE_FIELDS.has(mapped)
        ? rhs.split(',').map((s) => s.trim()).filter(Boolean)
        : rhs ? [rhs] : [];
    profile[mapped] = [...(profile[mapped] || []), ...items];
  }
  return startLine ? { source: `AGENTS.md:${startLine}`, ...profile } : null;
}

export function copyDirSync(src, dst) {
  const srcStat = fs.lstatSync(src);
  if (srcStat.isSymbolicLink()) throw new Error(`Refusing to copy symlink: ${src}`);
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dst, entry.name);
    const st = fs.lstatSync(from);
    if (st.isSymbolicLink()) throw new Error(`Refusing to copy symlink: ${from}`);
    if (st.isDirectory()) copyDirSync(from, to);
    else if (st.isFile()) fs.copyFileSync(from, to);
  }
}
