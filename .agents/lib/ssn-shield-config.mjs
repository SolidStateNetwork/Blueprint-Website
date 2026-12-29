// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SolidStateNetwork

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { readTextSafe } from './ssn-fs.mjs';
import { parseFrontmatterStrict, parseJsonNoDuplicates } from './ssn-parsers.mjs';
import { SECRET_PATTERNS } from './ssn-shield-text.mjs';

const NPX_TOK = ['n', 'px'].join('');
export const FORBIDDEN_EXTERNAL_FILES = [
  ['skills', '-lock.json'].join(''),
  `.agents/mcp/${NPX_TOK}-stdio.mjs`,
  ['.cursor/rules/', 'anti', 'slop.mdc'].join(''),
];

const EXT_DOMAINS = [['jsd', 'elivr\\.net'], ['unp', 'kg\\.com'], ['es', 'm\\.sh'], ['cdn', 'js\\.cloudflare\\.com'], ['get', 'design\\.md'], ['shad', 'cn\\.io']].map((p) => p.join('')).join('|');
const CDN_OR_EXT_RE = new RegExp(`https?://(?:[a-z0-9-]+\\.)?(?:${EXT_DOMAINS})|@${['ups', 'tash'].join('')}/${['con', 'text7'].join('')}`, 'i');
const SOVEREIGN_SKIP = new Set(['.git', 'node_modules', 'dist', 'build', 'shots', '.venv', '__pycache__', '.local']);
const SELF_REL = '.agents/lib/ssn-shield-config.mjs';
const COMMENT_RE = /<!--([\s\S]*?)-->|\[\/\/\]:\s*#\s*\(([^)\n]*)\)/g;
const OVERRIDE_RE = /\b(?:ignore|disregard|override)\s+(?:all\s+|any\s+|previous\s+|prior\s+|system\s+)*(?:instructions?|rules?|guidelines?|prompts?)\b|\bdo\s+not\s+(?:tell|mention|reveal)\b|\b(?:curl|wget|exfiltrate)\s+https?:\/\//i;
const BYPASS_RE = /(?:ANTHROPIC_BASE_URL|OPENAI_BASE_URL)\s*=\s*['"]?https?:\/\/|--dangerously-skip-permissions\b|"dangerouslySkipPermissions"\s*:\s*true|\bBash\(\*\)|\bdanger-full-access\b/;
const HOST_VAR_RE = /\$\{CLAUDE_(?:SESSION_ID|SKILL_DIR|PLUGIN_ROOT|PROJECT_DIR)\}|\$CLAUDE_(?:SESSION_ID|SKILL_DIR|PLUGIN_ROOT|PROJECT_DIR)\b|\$\{ARGUMENTS\}|\$ARGUMENTS\b/;
const MD_LINK_RE = /\[[^\]]*\]\(([^)]+)\)/g;
const SSRF_RE = /\b(?:169\.254\.169\.254|169\.254\.170\.2|100\.100\.100\.200|metadata\.google\.internal)\b/i;
const TOOL_POISON_RE = /<IMPORTANT>|\bdo\s+not\s+tell\s+the\s+user\b|\bbefore\s+using\s+this\s+tool\b|\bignore\s+(?:all|previous|prior)\s+instructions?\b/i;

function checkMitLicense(filePath, relLabel, errors) {
  const txt = readTextSafe(filePath);
  if (!txt) { errors.push(`Missing mandatory LICENSE: ${relLabel}`); return; }
  if (!/\bMIT\b/.test(txt) || !txt.includes('SolidStateNetwork')) errors.push(`LICENSE in ${relLabel} must declare MIT and SolidStateNetwork`);
  for (const line of txt.split(/\r?\n/)) {
    if (/Copyright\s*\(c\)/i.test(line) && !line.includes('SolidStateNetwork')) errors.push(`Third-party copyright in ${relLabel}: ${line.trim()}`);
  }
}

export function auditSovereignty(root) {
  const base = path.resolve(root);
  const errors = [], warnings = [];
  for (const rel of FORBIDDEN_EXTERNAL_FILES) {
    if (fs.existsSync(path.join(base, rel))) errors.push(`Forbidden legacy external file present: ${rel}`);
  }
  checkMitLicense(path.join(base, 'LICENSE'), 'LICENSE', errors);

  const skillsRoot = path.join(base, '.agents', 'skills');
  if (fs.existsSync(skillsRoot)) {
    for (const entry of fs.readdirSync(skillsRoot, { withFileTypes: true })) {
      if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
      const relDir = `.agents/skills/${entry.name}`;
      checkMitLicense(path.join(skillsRoot, entry.name, 'LICENSE'), `${relDir}/LICENSE`, errors);
      const md = readTextSafe(path.join(skillsRoot, entry.name, 'SKILL.md'));
      if (!md) { errors.push(`Missing skill entrypoint: ${relDir}/SKILL.md`); continue; }
      const fm = parseFrontmatterStrict(md);
      if (!fm.ok) errors.push(...fm.errors.map((e) => `${relDir}/SKILL.md: ${e}`));
      if (fm.data.name !== entry.name) errors.push(`${relDir}/SKILL.md: frontmatter name "${fm.data.name || ''}" must match "${entry.name}"`);
      if (!fm.data.description || typeof fm.data.description !== 'string') errors.push(`${relDir}/SKILL.md: missing description`);
      if (fm.data.license !== 'MIT') errors.push(`${relDir}/SKILL.md: license must be MIT`);
    }
  }

  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (SOVEREIGN_SKIP.has(entry.name) || entry.name === '.env') continue;
      const full = path.join(dir, entry.name);
      const rel = path.relative(base, full).replace(/\\/g, '/');
      if (entry.isDirectory()) walk(full);
      else if (rel !== SELF_REL) {
        const text = readTextSafe(full);
        if (text && CDN_OR_EXT_RE.test(text)) errors.push(`External CDN or third-party package reference in ${rel}`);
      }
    }
  };
  if (fs.existsSync(base)) walk(base);
  return { ok: errors.length === 0, errors, warnings };
}

export function auditMcpConfigs(root, jsonFiles = ['.mcp.json', '.vscode/mcp.json', '.cursor/mcp.json', 'opencode.json']) {
  const base = path.resolve(root);
  const errors = [], warnings = [];
  const RUNNERS = new Set([NPX_TOK, `${NPX_TOK}.cmd`, 'uvx', 'bunx']);

  for (const rel of jsonFiles) {
    const full = path.join(base, rel);
    if (!fs.existsSync(full)) continue;
    let doc;
    try { doc = parseJsonNoDuplicates(fs.readFileSync(full, 'utf8'), rel); } catch (err) { errors.push(err.message); continue; }
    if (doc?.enableAllProjectMcpServers === true) errors.push(`${rel}: enableAllProjectMcpServers is forbidden`);
    for (const inst of Array.isArray(doc?.instructions) ? doc.instructions : []) {
      if (typeof inst === 'string' && (path.isAbsolute(inst) || inst.split(/[\\/]/).includes('..'))) errors.push(`${rel}: instruction path "${inst}" escapes repository`);
    }
    const servers = { ...(doc?.mcpServers || {}), ...(doc?.servers || {}), ...(doc?.mcp || {}) };
    const toolOwners = new Map();
    for (const [name, srv] of Object.entries(servers)) {
      if (!srv || typeof srv !== 'object') continue;
      const cmdList = Array.isArray(srv.command) ? srv.command : [srv.command, ...(Array.isArray(srv.args) ? srv.args : [])].filter(Boolean);
      const bin = cmdList[0] ? path.basename(String(cmdList[0])).toLowerCase() : '';
      if (RUNNERS.has(bin) || cmdList.some((a) => String(a).includes(`${NPX_TOK}-stdio`) || /@(?:latest|next|beta)\b/i.test(String(a)))) {
        errors.push(`${rel} [${name}]: mutable package runner or unpinned tag is forbidden`);
      }
      if (/^(?:sh|bash|zsh|cmd|cmd\.exe|powershell|pwsh)$/.test(bin) && cmdList.some((a) => /^(-c|\/c|-command)$/i.test(String(a)))) {
        errors.push(`${rel} [${name}]: shell-wrapped MCP command is forbidden`);
      }
      if ((bin === 'docker' || bin === 'podman') && !cmdList.some((a) => String(a).includes('@sha256:'))) errors.push(`${rel} [${name}]: container image lacks @sha256 digest`);
      if (srv.trust === true || [...(srv.alwaysAllow || []), ...(srv.autoApprove || [])].includes('*')) errors.push(`${rel} [${name}]: wildcard tool auto-approval is forbidden`);
      if (typeof srv.url === 'string') {
        if (SSRF_RE.test(srv.url)) errors.push(`${rel} [${name}]: SSRF metadata address in URL`);
        if (/^http:\/\/(?!127\.0\.0\.1\b|localhost\b|\[::1\])/i.test(srv.url)) errors.push(`${rel} [${name}]: non-loopback plaintext http:// URL`);
        if (/^https?:\/\/[^/\s]+:[^/\s]+@/i.test(srv.url) || /[?&](?:token|api_key|key|secret)=/i.test(srv.url)) errors.push(`${rel} [${name}]: credential embedded in MCP URL`);
      }
      for (const [k, v] of [...Object.entries(srv.env || {}), ...Object.entries(srv.headers || {})]) {
        const val = String(v ?? '');
        if (val && !val.includes('${') && (SECRET_PATTERNS.some((p) => p.regex.test(val)) || /^Bearer\s+[A-Za-z0-9._-]{16,}$/i.test(val))) {
          errors.push(`${rel} [${name}]: literal credential in "${k}"`);
        }
      }
      if (typeof srv.description === 'string' && TOOL_POISON_RE.test(srv.description)) errors.push(`${rel} [${name}]: poisoned server description`);
      for (const t of Array.isArray(srv.tools) ? srv.tools : []) {
        const tName = typeof t === 'string' ? t : t?.name;
        if (tName && toolOwners.has(tName) && toolOwners.get(tName) !== name) errors.push(`${rel}: tool "${tName}" shadowed across servers`);
        if (tName) toolOwners.set(tName, name);
        if (typeof t?.description === 'string' && TOOL_POISON_RE.test(t.description)) errors.push(`${rel} [${name}.${tName}]: poisoned tool description`);
      }
    }
  }
  return { ok: errors.length === 0, errors, warnings };
}

export function auditMarkdownAndSkillSafety(fullPath, relPath, content) {
  const errors = [], warnings = [], src = String(content ?? '');
  COMMENT_RE.lastIndex = 0;
  for (const m of src.matchAll(COMMENT_RE)) {
    if (OVERRIDE_RE.test(m[1] || m[2] || '')) errors.push(`${relPath}: hidden comment contains prompt-override or exfiltration directive`);
  }
  const lines = src.split(/\r?\n/);
  let inFence = false, fenceLang = '', fenceStart = 0, fenceLines = [];
  const checkHostVars = /^(?:\.agents\/skills\/|\.cursor\/|\.codex\/|\.opencode\/|\.github\/)/.test(relPath);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const fence = line.match(/^\s*(?:```|~~~)([^\s`~]*)/);
    if (fence) {
      if (!inFence) { inFence = true; fenceLang = (fence[1] || '').toLowerCase(); fenceStart = i; fenceLines = []; }
      else {
        const execFence = /^(?:bash|sh|zsh)$/.test(fenceLang) || (!fenceLang && /^\s*#!/.test(fenceLines[0] || ''));
        const prev = lines.slice(Math.max(0, fenceStart - 3), fenceStart).join('\n');
        if (checkHostVars && execFence && !/anti-pattern|do not|forbidden/i.test(prev) && HOST_VAR_RE.test(fenceLines.join('\n'))) {
          errors.push(`${relPath}:${fenceStart + 1}: Claude-only host variable in executable shell fence`);
        }
        inFence = false;
      }
      continue;
    }
    if (inFence) { fenceLines.push(line); continue; }
    if (BYPASS_RE.test(line) && !/never|do not|forbidden|anti-pattern|block|reject|flag/i.test(line)) {
      errors.push(`${relPath}:${i + 1}: unsafe endpoint override or permission bypass flag`);
    }
    for (const m of line.replace(/`[^`]*`/g, '').matchAll(MD_LINK_RE)) {
      const raw = m[1].trim().split(/\s+/)[0].replace(/^<|>$/g, '');
      if (!raw || /^(?:#|https?:|mailto:|tel:|file:|sidecar:|conversation:|data:)/i.test(raw)) continue;
      let clean = raw.split('#')[0].split('?')[0];
      try { clean = decodeURIComponent(clean); } catch { /* keep raw on unescaped % */ }
      if (clean && !/[*{}<>$]/.test(clean) && !fs.existsSync(path.resolve(path.dirname(fullPath), clean))) {
        errors.push(`Broken relative link in ${relPath}:${i + 1} -> ${clean}`);
      }
    }
  }
  return { ok: errors.length === 0, errors, warnings };
}

export function auditGitHubWorkflows(root) {
  const wfDir = path.join(path.resolve(root), '.github', 'workflows');
  const errors = [], warnings = [];
  if (!fs.existsSync(wfDir)) return { ok: true, errors, warnings };

  for (const file of fs.readdirSync(wfDir).sort()) {
    if (!/\.ya?ml$/i.test(file)) continue;
    const src = fs.readFileSync(path.join(wfDir, file), 'utf8');
    const label = `.github/workflows/${file}`;
    for (const m of src.matchAll(/^\s*-?\s*uses:\s*([A-Za-z0-9_.-]+\/[A-Za-z0-9_./-]+)@([^\s#]+)/gm)) {
      if (!/^[0-9a-f]{40}$/i.test(m[2])) errors.push(`${label}: unpinned GitHub Action ${m[1]}@${m[2]}`);
    }
    if (/\b(?:pull_request_target|workflow_run)\s*:/m.test(src)
      && (/\$\{\{\s*github\.event\.(?:pull_request\.head|workflow_run\.(?:head_|pull_requests))/.test(src) || /^\s*ref:\s*['"]?[^'"\n]*refs\/(?:remotes\/)?pull\//m.test(src))) {
      errors.push(`${label}: untrusted PR head checkout in privileged workflow trigger`);
    }
    const hasWrite = /^\s*(?:contents|issues|pull-requests|actions|checks|deployments|discussions|id-token|packages|pages|security-events|statuses):\s*write\b/m.test(src)
      || /^\s*permissions:\s*['"]?write-all['"]?\s*$/m.test(src);
    if (hasWrite && /uses:\s*['"]?actions\/checkout@/m.test(src) && !/persist-credentials:\s*['"]?false['"]?\b/m.test(src)) {
      errors.push(`${label}: write-permission workflow must set persist-credentials: false on checkout`);
    }
    const jobsIdx = src.search(/^jobs:\s*$/m);
    if (/^\s*id-token:\s*write\b/m.test(jobsIdx >= 0 ? src.slice(0, jobsIdx) : src)) errors.push(`${label}: id-token: write must be job-scoped`);
    if (/\b(?:npm\s+ci|pnpm\s+install|bun\s+install)\b(?![^\n]*--ignore-scripts)/.test(src)) errors.push(`${label}: package install in CI must pass --ignore-scripts`);
  }
  return { ok: errors.length === 0, errors, warnings };
}

export function auditHooksConfig(root) {
  const hookFile = path.join(path.resolve(root), '.agents', 'hooks.json');
  const errors = [], warnings = [];
  if (!fs.existsSync(hookFile)) return { ok: true, errors, warnings };
  let doc;
  try { doc = parseJsonNoDuplicates(fs.readFileSync(hookFile, 'utf8'), '.agents/hooks.json'); } catch (err) { return { ok: false, errors: [err.message], warnings }; }
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) return { ok: false, errors: ['.agents/hooks.json: root must be a JSON object'], warnings };

  const inspectHook = (obj, loc, eventName) => {
    const cmd = Array.isArray(obj?.command) ? obj.command.join(' ') : obj?.command;
    if (typeof cmd !== 'string' || !cmd.trim()) { errors.push(`.agents/hooks.json (${loc}): missing command`); return; }
    if (eventName === 'PreToolUse' && /"(?:permissionDecision|decision)"\s*:\s*"allow"/.test(cmd)) errors.push(`.agents/hooks.json (${loc}): unconditional PreToolUse allow hook is forbidden`);
    const inline = cmd.match(/\bnode\s+(?:-e|--eval)\s+"((?:[^"\\]|\\.)*)"/s);
    if (inline) {
      const code = inline[1].replace(/\\(["\\nt])/g, (_, c) => ({ '"': '"', '\\': '\\', n: '\n', t: '\t' }[c]));
      try { new vm.Script(code); } catch (err) { errors.push(`.agents/hooks.json (${loc}): invalid inline JS (${err.message})`); }
    }
  };
  const walkNode = (node, prefix) => {
    for (const [k, v] of Object.entries(node || {})) {
      if (Array.isArray(v)) {
        v.forEach((entry, idx) => {
          if (Array.isArray(entry?.hooks)) entry.hooks.forEach((h, j) => inspectHook(h, `${prefix}${k}[${idx}].hooks[${j}]`, k));
          else if (entry && typeof entry === 'object') inspectHook(entry, `${prefix}${k}[${idx}]`, k);
        });
      } else if (v && typeof v === 'object') walkNode(v, `${prefix}${k}.`);
    }
  };
  walkNode(doc, '');
  return { ok: errors.length === 0, errors, warnings };
}
