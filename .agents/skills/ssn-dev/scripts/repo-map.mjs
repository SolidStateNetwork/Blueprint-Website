#!/usr/bin/env node
/**
 * Copyright (c) 2026 SolidStateNetwork (MIT License)
 * Read-only deterministic repository topology, manifest, and CI step mapper.
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { IGNORED_DIRS, readTextSafe } from '../../../lib/ssn-fs.mjs';
import { parseJsonNoDuplicates } from '../../../lib/ssn-parsers.mjs';

const MANIFEST_NAMES = [
  'package.json',
  'tsconfig.json',
  'pyproject.toml',
  'requirements.txt',
  'go.mod',
  'Cargo.toml',
  'Makefile',
  'AGENTS.md',
  'CLAUDE.md',
  'GEMINI.md',
  'README.md',
  'opencode.json',
];

const toPosix = (p) => p.split(path.sep).join('/');

function listDirSorted(dirPath) {
  try {
    return fs.readdirSync(dirPath, { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name));
  } catch {
    return [];
  }
}

function collectTree(root, current = root, depth = 0, maxDepth = 3, maxEntries = 200, out = []) {
  if (depth > maxDepth || out.length >= maxEntries) return out;
  const entries = listDirSorted(current);
  for (const entry of entries) {
    if (out.length >= maxEntries) break;
    if (IGNORED_DIRS.has(entry.name) && entry.isDirectory()) continue;
    const full = path.join(current, entry.name);
    const rel = toPosix(path.relative(root, full));
    out.push(entry.isDirectory() ? `${rel}/` : rel);
    if (entry.isDirectory() && depth < maxDepth) {
      collectTree(root, full, depth + 1, maxDepth, maxEntries, out);
    }
  }
  return out;
}

function collectManifests(root) {
  const found = [];
  for (const name of MANIFEST_NAMES) {
    const full = path.join(root, name);
    if (fs.existsSync(full) && fs.statSync(full).isFile()) {
      found.push(name);
    }
  }
  const pkgPath = path.join(root, 'package.json');
  let packageInfo = null;
  if (fs.existsSync(pkgPath)) {
    const raw = readTextSafe(pkgPath, { maxBytes: 256 * 1024 });
    if (raw) {
      try {
        const pkg = parseJsonNoDuplicates(raw, 'package.json');
        packageInfo = {
          name: typeof pkg.name === 'string' ? pkg.name : null,
          type: typeof pkg.type === 'string' ? pkg.type : 'commonjs',
          scripts: pkg.scripts && typeof pkg.scripts === 'object' ? pkg.scripts : {},
          deps: Object.keys(pkg.dependencies || {}).sort(),
          devDeps: Object.keys(pkg.devDependencies || {}).sort(),
        };
      } catch (err) {
        packageInfo = { error: err.message };
      }
    }
  }
  return { found, packageInfo };
}

function extractWorkflowRuns(root) {
  const wfDir = path.join(root, '.github', 'workflows');
  const results = [];
  if (!fs.existsSync(wfDir)) return results;
  for (const entry of listDirSorted(wfDir)) {
    if (!entry.isFile() || !/\.ya?ml$/i.test(entry.name)) continue;
    const full = path.join(wfDir, entry.name);
    const raw = readTextSafe(full, { maxBytes: 256 * 1024 });
    if (!raw) continue;
    const lines = raw.replace(/\r\n/g, '\n').split('\n');
    const commands = [];
    for (let i = 0; i < lines.length; i += 1) {
      const m = lines[i].match(/^(\s*)(?:-\s+)?run:\s*(.*)$/);
      if (!m) continue;
      const indent = m[1].length;
      const value = m[2].trim();
      if (value === '|' || value === '>') {
        const block = [];
        for (let j = i + 1; j < lines.length; j += 1) {
          const line = lines[j];
          if (line.trim() === '') continue;
          const nextIndent = line.match(/^(\s*)/)[1].length;
          if (nextIndent <= indent) break;
          block.push(line.trim());
        }
        if (block.length > 0) commands.push(block.join(' && '));
      } else if (value) {
        commands.push(value.replace(/^['"]|['"]$/g, ''));
      }
    }
    results.push({
      file: toPosix(path.join('.github', 'workflows', entry.name)),
      runSteps: commands,
    });
  }
  return results;
}

function collectSkillNames(root) {
  const skillsDir = path.join(root, '.agents', 'skills');
  if (!fs.existsSync(skillsDir)) return [];
  return listDirSorted(skillsDir)
    .filter((e) => e.isDirectory() && fs.existsSync(path.join(skillsDir, e.name, 'SKILL.md')))
    .map((e) => e.name);
}

export function buildRepoMap(rootInput = '.') {
  const root = path.resolve(rootInput);
  const { found: manifests, packageInfo } = collectManifests(root);
  const workflows = extractWorkflowRuns(root);
  const tree = collectTree(root, root, 0, 3, 200);
  const skills = collectSkillNames(root);
  return {
    root: toPosix(root),
    manifests,
    package: packageInfo,
    workflows,
    skills,
    tree,
    truncated: tree.length >= 200,
  };
}

function formatText(map) {
  const out = [];
  out.push(`Repository: ${path.basename(map.root)}`);
  out.push(`Manifests (${map.manifests.length}): ${map.manifests.join(', ') || 'none'}`);
  if (map.package && !map.package.error) {
    const scripts = Object.entries(map.package.scripts);
    out.push(`Package: ${map.package.name || '(unnamed)'} (${map.package.type}), ${map.package.deps.length} deps, ${map.package.devDeps.length} devDeps`);
    if (scripts.length > 0) {
      out.push('Scripts:');
      for (const [k, v] of scripts) out.push(`  - ${k}: ${v}`);
    }
  } else if (map.package && map.package.error) {
    out.push(`Package parse error: ${map.package.error}`);
  }
  if (map.workflows.length > 0) {
    out.push('CI Workflows:');
    for (const wf of map.workflows) {
      out.push(`  - ${wf.file}: ${wf.runSteps.length} run step(s)`);
      for (const cmd of wf.runSteps) out.push(`      ${cmd}`);
    }
  }
  if (map.skills.length > 0) {
    out.push(`Skills (${map.skills.length}): ${map.skills.join(', ')}`);
  }
  out.push(`Tree (${map.tree.length}${map.truncated ? '+' : ''} entries):`);
  for (const item of map.tree) out.push(`  ${item}`);
  return out.join('\n');
}

function parseArgs(argv) {
  let workspace = '.';
  let json = false;
  for (const arg of argv) {
    if (arg === '--json') json = true;
    else if (!arg.startsWith('-')) workspace = arg;
    else throw new Error(`Unknown flag: ${arg}`);
  }
  return { workspace, json };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const map = buildRepoMap(args.workspace);
  console.log(args.json ? JSON.stringify(map, null, 2) : formatText(map));
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    main();
  } catch (err) {
    console.error(`repo-map error: ${err.message}`);
    process.exit(1);
  }
}
