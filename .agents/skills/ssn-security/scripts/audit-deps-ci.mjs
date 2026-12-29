#!/usr/bin/env node
/**
 * Copyright (c) 2026 SolidStateNetwork (MIT License)
 * Zero-dependency static lockfile and GitHub Actions security auditor.
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { readTextSafe } from '../../../lib/ssn-fs.mjs';
import { parseJsonNoDuplicates } from '../../../lib/ssn-parsers.mjs';

const SHA40_RE = /^[0-9a-f]{40}$/i;
const INSTALL_SCRIPTS = new Set(['preinstall', 'install', 'postinstall', 'prepare']);
const UNPINNED_RANGE_RE = /^(?:\*|latest|x|X|\d+\.x|\d+\.\*|>=?|<=?)/;
const UNTRUSTED_HEAD_RE = /github\.event\.(?:pull_request\.head\.(?:sha|ref)|workflow_run\.head_(?:sha|branch))/;

const toPosix = (p) => p.split(path.sep).join('/');

function checkDepSpecifier(file, name, spec, findings) {
  const val = String(spec || '').trim();
  if (/^https?:\/\//i.test(val)) {
    findings.push({ severity: 'error', rule: 'tarball-url-dep', file, detail: `${name}: direct URL dependency (${val})` });
  } else if (/^(?:git(?:\+\w+)?:|github:)/i.test(val)) {
    const hash = val.includes('#') ? val.split('#').pop() : '';
    if (!SHA40_RE.test(hash)) {
      findings.push({ severity: 'error', rule: 'unpinned-git-dep', file, detail: `${name}: git dependency not pinned to 40-hex SHA (${val})` });
    }
  } else if (UNPINNED_RANGE_RE.test(val) || val.includes('||')) {
    findings.push({ severity: 'warn', rule: 'unpinned-npm-dep', file, detail: `${name}: loose version specifier (${val})` });
  }
}

function auditPackageJson(root, findings) {
  const file = 'package.json';
  const full = path.join(root, file);
  if (!fs.existsSync(full)) return;
  const raw = readTextSafe(full, { maxBytes: 512 * 1024 });
  if (!raw) return;
  let pkg;
  try {
    pkg = parseJsonNoDuplicates(raw, file);
  } catch (err) {
    findings.push({ severity: 'error', rule: 'invalid-manifest', file, detail: err.message });
    return;
  }
  for (const field of ['dependencies', 'devDependencies', 'optionalDependencies']) {
    const deps = pkg[field];
    if (!deps || typeof deps !== 'object') continue;
    for (const [name, spec] of Object.entries(deps)) {
      checkDepSpecifier(file, name, spec, findings);
    }
  }
  if (pkg.scripts && typeof pkg.scripts === 'object') {
    for (const name of Object.keys(pkg.scripts)) {
      if (INSTALL_SCRIPTS.has(name)) {
        findings.push({ severity: 'warn', rule: 'install-script', file, detail: `Root lifecycle script "${name}" present` });
      }
    }
  }
}

function areInstallScriptsNeutralized(root) {
  const npmrc = readTextSafe(path.join(root, '.npmrc')) || '';
  if (/^\s*ignore-scripts\s*=\s*true\s*(?:#.*)?$/m.test(npmrc)) return true;
  const wfDir = path.join(root, '.github', 'workflows');
  if (!fs.existsSync(wfDir)) return false;
  let sawInstall = false;
  for (const entry of fs.readdirSync(wfDir, { withFileTypes: true })) {
    if (!entry.isFile() || !/\.ya?ml$/i.test(entry.name)) continue;
    const txt = readTextSafe(path.join(wfDir, entry.name)) || '';
    for (const m of txt.matchAll(/\bnpm\s+(?:ci|install)\b([^\n]*)/g)) {
      sawInstall = true;
      if (!m[1].includes('--ignore-scripts')) return false;
    }
  }
  return sawInstall;
}

function auditLockfile(root, file, findings, neutralized = false) {
  const full = path.join(root, file);
  if (!fs.existsSync(full)) return;
  const raw = readTextSafe(full, { maxBytes: 4 * 1024 * 1024 });
  if (!raw) return;
  let lock;
  try {
    lock = parseJsonNoDuplicates(raw, file);
  } catch (err) {
    findings.push({ severity: 'error', rule: 'invalid-lockfile', file, detail: err.message });
    return;
  }
  const packages = lock.packages && typeof lock.packages === 'object' ? lock.packages : {};
  for (const [pkgKey, meta] of Object.entries(packages)) {
    if (!pkgKey || !meta || typeof meta !== 'object') continue;
    if (meta.hasInstallScript) {
      findings.push({ severity: neutralized ? 'info' : 'warn', rule: 'lockfile-install-script', file, detail: `${pkgKey} declares an install lifecycle script${neutralized ? ' (neutralized by ignore-scripts)' : ''}` });
    }
    if (typeof meta.resolved === 'string' && /^(?:git(?:\+\w+)?:)/i.test(meta.resolved)) {
      const hash = meta.resolved.includes('#') ? meta.resolved.split('#').pop() : '';
      if (!SHA40_RE.test(hash)) {
        findings.push({ severity: 'error', rule: 'unpinned-lockfile-git', file, detail: `${pkgKey}: ${meta.resolved}` });
      }
    }
  }
}

function hasWritePermission(sectionText) {
  return /\bpermissions:\s*write-all\b/.test(sectionText)
    || /^\s*[a-z-]+:\s*write\s*$/m.test(sectionText);
}

function splitWorkflowJobs(text) {
  const lines = text.split('\n');
  const jobsIdx = lines.findIndex((l) => /^jobs:\s*$/.test(l));
  if (jobsIdx === -1) return [];
  const jobs = [];
  let current = null;
  for (let i = jobsIdx + 1; i < lines.length; i += 1) {
    const line = lines[i];
    if (/^\S/.test(line) && !line.startsWith('#')) break;
    const jobMatch = line.match(/^  ([A-Za-z0-9_-]+):\s*$/);
    if (jobMatch) {
      if (current) jobs.push(current);
      current = { name: jobMatch[1], startLine: i + 1, lines: [line] };
    } else if (current) {
      current.lines.push(line);
    }
  }
  if (current) jobs.push(current);
  return jobs;
}

function auditWorkflowFile(full, file, findings) {
  const raw = readTextSafe(full, { maxBytes: 512 * 1024 });
  if (!raw) return;
  const text = raw.replace(/\r\n/g, '\n');
  const lines = text.split('\n');
  const jobsIdx = lines.findIndex((l) => /^jobs:\s*$/.test(l));
  const header = (jobsIdx === -1 ? lines : lines.slice(0, jobsIdx)).join('\n');
  const riskyTrigger = /\b(?:pull_request_target|workflow_run)\b/.test(header);
  const topWrite = hasWritePermission(header);

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const usesMatch = line.match(/^\s*(?:-\s+)?uses:\s*([^\s#]+)/);
    if (usesMatch) {
      const target = usesMatch[1].replace(/^['"]|['"]$/g, '');
      if (!target.startsWith('./')) {
        if (target.startsWith('docker://')) {
          if (!/@sha256:[0-9a-f]{64}$/i.test(target)) {
            findings.push({ severity: 'error', rule: 'unpinned-action', file, line: i + 1, detail: `Docker action lacks sha256 digest: ${target}` });
          }
        } else {
          const atIdx = target.lastIndexOf('@');
          const ref = atIdx >= 0 ? target.slice(atIdx + 1) : '';
          if (!SHA40_RE.test(ref)) {
            findings.push({ severity: 'error', rule: 'unpinned-action', file, line: i + 1, detail: `Action not pinned to 40-hex SHA: ${target}` });
          }
        }
      }
    }
  }

  for (const job of splitWorkflowJobs(text)) {
    const jobText = job.lines.join('\n');
    const jobWrite = topWrite || hasWritePermission(jobText);
    const stepChunks = jobText.split(/\n(?=\s{6}-\s)/);
    for (const step of stepChunks) {
      const isCheckout = /uses:\s*['"]?actions\/checkout@/.test(step);
      if (!isCheckout) continue;
      if (riskyTrigger && UNTRUSTED_HEAD_RE.test(step)) {
        findings.push({ severity: 'error', rule: 'untrusted-head-checkout', file, detail: `Job "${job.name}" checks out untrusted PR head under pull_request_target/workflow_run` });
      }
      if (jobWrite && !/persist-credentials:\s*false\b/.test(step)) {
        findings.push({ severity: 'error', rule: 'persist-credentials-enabled', file, detail: `Job "${job.name}" has write permissions without persist-credentials: false on actions/checkout` });
      }
    }
  }
}

export function auditDepsAndCi(rootInput = '.') {
  const root = path.resolve(rootInput);
  const findings = [];
  auditPackageJson(root, findings);
  const neutralized = areInstallScriptsNeutralized(root);
  auditLockfile(root, 'package-lock.json', findings, neutralized);
  auditLockfile(root, 'npm-shrinkwrap.json', findings, neutralized);

  const wfDir = path.join(root, '.github', 'workflows');
  if (fs.existsSync(wfDir)) {
    const entries = fs.readdirSync(wfDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (!entry.isFile() || !/\.ya?ml$/i.test(entry.name)) continue;
      const full = path.join(wfDir, entry.name);
      auditWorkflowFile(full, toPosix(path.join('.github', 'workflows', entry.name)), findings);
    }
  }

  const errors = findings.filter((f) => f.severity === 'error');
  const warnings = findings.filter((f) => f.severity === 'warn');
  return { ok: errors.length === 0, errors, warnings, findings };
}

function main() {
  let workspace = '.', json = false, strict = false;
  for (const arg of process.argv.slice(2)) {
    if (arg === '--json') json = true;
    else if (arg === '--strict') strict = true;
    else if (!arg.startsWith('-')) workspace = arg;
    else throw new Error(`Unknown flag: ${arg}`);
  }
  const report = auditDepsAndCi(workspace);
  if (json) console.log(JSON.stringify(report, null, 2));
  else {
    console.log(`Supply-chain & CI audit: ${report.errors.length} error(s), ${report.warnings.length} warning(s)`);
    for (const f of report.findings) console.log(`  [${f.severity}] ${f.rule} ${f.line ? `${f.file}:${f.line}` : f.file}: ${f.detail}`);
  }
  if (!report.ok || (strict && report.warnings.length > 0)) process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try { main(); } catch (err) { console.error(`audit-deps-ci error: ${err.message}`); process.exit(1); }
}
