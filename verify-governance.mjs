#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SolidStateNetwork

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { IGNORED_DIRS, countTextLines, loadDevProfile, readTextSafe, runGit } from './.agents/lib/ssn-fs.mjs';
import { parseFrontmatterStrict } from './.agents/lib/ssn-parsers.mjs';
import { validateRoleContracts } from './.agents/lib/ssn-roles.mjs';
import { scanTextHygiene } from './.agents/lib/ssn-shield-text.mjs';
import {
  auditGitHubWorkflows,
  auditHooksConfig,
  auditMarkdownAndSkillSafety,
  auditMcpConfigs,
  auditSovereignty,
} from './.agents/lib/ssn-shield-config.mjs';
import { validateUxFile } from './.agents/skills/ssn-ux/scripts/validate-ux.mjs';

export const REQUIRED_FILES = [
  'LICENSE',
  'AGENTS.md',
  'CLAUDE.md',
  'GEMINI.md',
  'opencode.json',
  '.mcp.json',
  '.vscode/mcp.json',
  '.cursor/mcp.json',
  '.github/copilot-instructions.md',
  '.cursor/rules/ssn-governance.mdc',
  '.cursor/rules/ssn-craft.mdc',
  '.agents/hooks.json',
  '.agents/mcp/ssn-memory-mcp.mjs',
  '.agents/lib/ssn-fs.mjs',
  '.agents/lib/ssn-parsers.mjs',
  '.agents/lib/ssn-shield-text.mjs',
  '.agents/lib/ssn-shield-config.mjs',
  '.agents/lib/ssn-project-detect.mjs',
  '.agents/lib/ssn-harness-compiler.mjs',
  '.agents/lib/ssn-install-state.mjs',
  '.agents/lib/ssn-memory-db.mjs',
  '.agents/lib/ssn-cdp.mjs',
  '.agents/lib/ssn-roles.mjs',
  '.agents/lib/ssn-roe.mjs',
  '.ai/01-architecture.md',
  '.ai/02-blackbox-rules.md',
  '.ai/03-roadmap.md',
  '.ai/04-decisions.md',
  '.ai/05-patterns.md',
];

export const BUNDLED_SKILLS = [
  'ssn-dev',
  'ssn-ship',
  'ssn-security',
  'ssn-design',
  'ssn-ux',
  'ssn-motion',
  'ssn-visual-audit',
  'ssn-canvas',
  'ssn-docs',
  'site-kickoff',
  'site-ui',
  'site-copy-de',
  'site-seo-cro',
  'higgsfield-web-assets',
];

export const BUNDLED_AGENTS = [
  'ssn-explorer',
  'ssn-architect',
  'ssn-planner',
  'ssn-tdd-guide',
  'ssn-build-fixer',
  'ssn-code-reviewer',
  'ssn-security-reviewer',
  'ssn-spec-miner',
  'ssn-product-skeptic',
  'ssn-finding-verifier',
  'ssn-finding-reporter',
];

const MCP_CONFIG_FILES = ['.mcp.json', '.vscode/mcp.json', '.cursor/mcp.json', 'opencode.json'];
const GOVERNED_SUBDIRS = ['.agents/lib', '.agents/mcp', '.agents/hooks', '.agents/agents', '.agents/stacks', '.agents/roles', '.agents/skills', '.cursor/rules'];
const INNER_SKIP_DIRS = new Set(['.git', 'node_modules', '__pycache__']);
const BINARY_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.woff', '.woff2', '.ttf', '.otf', '.pdf', '.zip', '.wasm', '.sqlite']);
const CODE_EXTENSIONS = new Set(['.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.astro', '.py', '.go', '.rs', '.java', '.cs', '.cpp', '.c', '.h', '.rb', '.php', '.swift', '.kt']);
const VALID_AGENT_TIERS = new Set(['fast', 'balanced', 'deep']);

export function runGovernanceChecks(rootDir = process.cwd(), { quiet = false } = {}) {
  const root = path.resolve(rootDir);
  const rawLimit = Number.parseInt(loadDevProfile(root)?.fileLimit?.[0] ?? '', 10);
  const projectFileLimit = Number.isFinite(rawLimit) && rawLimit > 0 ? rawLimit : 300;
  let errors = 0;
  let warnings = 0;
  const messages = [];

  const fail = (msg) => { errors++; messages.push(`❌ ${msg}`); if (!quiet) console.error(`❌ ${msg}`); };
  const warn = (msg) => { warnings++; messages.push(`⚠️  ${msg}`); if (!quiet) console.warn(`⚠️  ${msg}`); };
  const absorb = (res) => {
    for (const e of res.errors || []) fail(e);
    for (const w of res.warnings || []) warn(w);
  };

  if (!quiet) console.log('🔍 Running SolidStateNetwork Governance & Shield Checks...\n');

  for (const relPath of REQUIRED_FILES) {
    const fullPath = path.join(root, relPath);
    if (!fs.existsSync(fullPath)) fail(`Missing mandatory governance file: ${relPath}`);
    else if (relPath.startsWith('.ai/')) {
      const lines = countTextLines(readTextSafe(fullPath) || '');
      if (lines > 200) warn(`Memory bank file "${relPath}" has ${lines} lines (>200). Consider archiving old entries.`);
    }
  }

  for (const skill of BUNDLED_SKILLS) {
    const skillDir = path.join(root, '.agents', 'skills', skill);
    if (!fs.existsSync(path.join(skillDir, 'SKILL.md'))) fail(`Missing bundled skill entrypoint: .agents/skills/${skill}/SKILL.md`);
    if (!fs.existsSync(path.join(skillDir, 'LICENSE'))) fail(`Missing bundled skill LICENSE: .agents/skills/${skill}/LICENSE`);
  }

  for (const agent of BUNDLED_AGENTS) {
    const rel = `.agents/agents/${agent}.md`;
    const raw = readTextSafe(path.join(root, rel));
    if (!raw) { fail(`Missing bundled subagent: ${rel}`); continue; }
    const fm = parseFrontmatterStrict(raw);
    if (!fm.ok) fm.errors.forEach((e) => fail(`${rel}: ${e}`));
    else if (fm.data.name !== agent || !fm.data.description || !VALID_AGENT_TIERS.has(fm.data.tier) || !Array.isArray(fm.data.tools)) {
      fail(`${rel}: requires valid name="${agent}", description, tier (fast|balanced|deep), and tools array`);
    }
  }

  absorb(auditSovereignty(root));
  absorb(auditMcpConfigs(root, MCP_CONFIG_FILES));
  absorb(auditGitHubWorkflows(root));
  absorb(auditHooksConfig(root));
  absorb(validateRoleContracts(root));

  const gitignorePath = path.join(root, '.gitignore');
  if (fs.existsSync(gitignorePath)) {
    const giLines = new Set((readTextSafe(gitignorePath) || '').split(/\r?\n/).map((l) => l.trim()));
    if (!giLines.has('.env') || !giLines.has('.env.*')) fail('.gitignore must exclude both ".env" and ".env.*"');
  }

  const uxPath = path.join(root, 'UX.md');
  if (fs.existsSync(uxPath)) {
    const uxRes = validateUxFile(uxPath);
    if (!uxRes.ok) uxRes.errors.forEach((e) => fail(`UX.md: ${e}`));
    (uxRes.warnings || []).forEach((w) => warn(`UX.md: ${w}`));
  }

  const tracked = runGit(root, ['ls-files']);
  if (tracked.ok) {
    for (const file of tracked.stdout.split(/\r?\n/).filter(Boolean)) {
      const base = path.basename(file);
      if ((base === '.env' || base.startsWith('.env.')) && base !== '.env.example') {
        fail(`Secret leak risk: Environment file "${file}" is tracked by Git!`);
      }
    }
  }

  const visited = new Set();
  function inspectFile(fullPath, relPath) {
    if (visited.has(relPath) || relPath === '.env' || relPath === '.env.example') return;
    visited.add(relPath);
    const ext = path.extname(relPath).toLowerCase();
    if (BINARY_EXTENSIONS.has(ext)) return;
    const content = readTextSafe(fullPath, { rejectSymlink: true });
    if (content === null) return;
    const isMd = ext === '.md' || ext === '.mdx' || ext === '.mdc';
    const isCode = CODE_EXTENSIONS.has(ext);
    const maxLines = relPath.startsWith('.agents/') && ext === '.mjs'
      ? 300
      : ext === '.astro' ? Math.max(projectFileLimit, 500) : projectFileLimit;
    const hygiene = scanTextHygiene(content, { isMarkdown: isMd, isCode, maxLines });
    hygiene.errors.forEach((e) => fail(`${relPath}: ${e}`));
    hygiene.warnings.forEach((w) => warn(`${relPath}: ${w}`));
    if (isMd) absorb(auditMarkdownAndSkillSafety(fullPath, relPath, content));
  }

  function walkDir(dirPath, skipSet) {
    if (!fs.existsSync(dirPath)) return;
    for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
      if (skipSet.has(entry.name)) continue;
      const fullPath = path.join(dirPath, entry.name);
      const relPath = path.relative(root, fullPath).split(path.sep).join('/');
      const st = fs.lstatSync(fullPath);
      if (st.isSymbolicLink()) { fail(`Symbolic link is forbidden: ${relPath}`); continue; }
      if (st.isDirectory()) walkDir(fullPath, skipSet);
      else if (st.isFile()) inspectFile(fullPath, relPath);
    }
  }

  walkDir(root, IGNORED_DIRS);
  for (const sub of GOVERNED_SUBDIRS) walkDir(path.join(root, ...sub.split('/')), INNER_SKIP_DIRS);

  return { ok: errors === 0, errors, warnings, messages };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const res = runGovernanceChecks(process.cwd());
  if (!res.ok) {
    console.error(`\n💥 Governance check failed with ${res.errors} error(s) and ${res.warnings} warning(s).`);
    process.exit(1);
  }
  console.log(`✅ All governance checks passed (${res.warnings} warning(s)).`);
}
