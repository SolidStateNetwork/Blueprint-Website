// Copyright (c) 2026 SolidStateNetwork. MIT License.
import fs from 'node:fs';
import path from 'node:path';

export const SUPPORTED_STACKS = Object.freeze(['typescript', 'python', 'go', 'rust']);
export const UI_FRAMEWORKS = Object.freeze(['react', 'nextjs', 'astro', 'vue', 'svelte', 'tauri']);

const SKIP_SCAN_DIRS = new Set(['.git', 'node_modules', 'dist', 'build', '.venv', '__pycache__']);

function isRegularFile(filePath) {
  try {
    const stat = fs.lstatSync(filePath);
    return !stat.isSymbolicLink() && stat.isFile();
  } catch {
    return false;
  }
}

function readTextIfFile(filePath, maxBytes = 262144) {
  if (!isRegularFile(filePath)) return '';
  try {
    const buf = fs.readFileSync(filePath);
    return buf.subarray(0, maxBytes).toString('utf8');
  } catch {
    return '';
  }
}

function hasAnyFile(root, relPaths) {
  return relPaths.some((rel) => isRegularFile(path.join(root, rel)));
}

function hasExtensionInShallowDirs(root, extensions) {
  const extSet = new Set(extensions);
  for (const dir of [root, path.join(root, 'src'), path.join(root, 'app'), path.join(root, 'scripts'), path.join(root, 'tests')]) {
    let entries;
    try {
      const stat = fs.lstatSync(dir);
      if (stat.isSymbolicLink() || !stat.isDirectory()) continue;
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (entry.isSymbolicLink() || SKIP_SCAN_DIRS.has(entry.name)) continue;
      if (entry.isFile() && extSet.has(path.extname(entry.name).toLowerCase())) {
        return true;
      }
    }
  }
  return false;
}

function collectPackageJsonDeps(root) {
  const raw = readTextIfFile(path.join(root, 'package.json'));
  if (!raw) return new Set();
  try {
    const pkg = JSON.parse(raw);
    const deps = new Set();
    for (const field of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']) {
      const group = pkg?.[field];
      if (!group || typeof group !== 'object' || Array.isArray(group)) continue;
      for (const [name, spec] of Object.entries(group)) {
        const alias = typeof spec === 'string' && spec.match(/^npm:((?:@[^/\s@]+\/)?[^/\s@]+)(?:@.*)?$/);
        deps.add((alias ? alias[1] : name).toLowerCase());
      }
    }
    return deps;
  } catch {
    return new Set();
  }
}

function hasDepPrefix(deps, key) {
  const target = key.toLowerCase();
  for (const dep of deps) {
    if (dep === target) return true;
    if (dep.startsWith(target) && (target.endsWith('/') || /[/._-]/.test(dep[target.length] || ''))) {
      return true;
    }
  }
  return false;
}

function collectRustCrates(root) {
  const crates = new Set();
  for (const rel of ['Cargo.toml', 'src-tauri/Cargo.toml']) {
    const text = readTextIfFile(path.join(root, rel));
    if (!text) continue;
    let inDeps = false;
    for (const rawLine of text.split(/\r?\n/)) {
      const line = rawLine.split('#')[0].trim();
      if (!line) continue;
      if (line.startsWith('[')) {
        const sec = line.match(/^\[\s*(?:(?:dev|build)-)?dependencies(?:\.([A-Za-z0-9_-]+))?\s*\]$/);
        inDeps = Boolean(sec && !sec[1]);
        if (sec?.[1]) crates.add(sec[1].toLowerCase());
      } else if (inDeps) {
        const kv = line.match(/^([A-Za-z0-9_-]+)\s*=/);
        if (kv) crates.add(kv[1].toLowerCase());
      }
    }
  }
  return crates;
}

export function detectProjectStack(root = process.cwd()) {
  const projectRoot = path.resolve(root);
  const npmDeps = collectPackageJsonDeps(projectRoot);
  const rustCrates = collectRustCrates(projectRoot);
  const frameworks = [];

  if (hasDepPrefix(npmDeps, 'react')) frameworks.push('react');
  if (npmDeps.has('next') || hasAnyFile(projectRoot, ['next.config.js', 'next.config.mjs', 'next.config.ts', 'next.config.cjs'])) {
    frameworks.push('nextjs');
  }
  if (npmDeps.has('astro') || hasAnyFile(projectRoot, ['astro.config.mjs', 'astro.config.ts', 'astro.config.js'])) {
    frameworks.push('astro');
  }
  if (npmDeps.has('vue') || npmDeps.has('nuxt') || hasAnyFile(projectRoot, ['vue.config.js', 'nuxt.config.ts', 'nuxt.config.js'])) {
    frameworks.push('vue');
  }
  if (npmDeps.has('svelte') || npmDeps.has('@sveltejs/kit') || hasAnyFile(projectRoot, ['svelte.config.js', 'svelte.config.ts'])) {
    frameworks.push('svelte');
  }
  if (
    hasDepPrefix(npmDeps, '@tauri-apps/') ||
    rustCrates.has('tauri') ||
    hasAnyFile(projectRoot, ['tauri.conf.json', 'src-tauri/tauri.conf.json'])
  ) {
    frameworks.push('tauri');
  }

  const stacks = [];
  const hasTsMarker = hasAnyFile(projectRoot, ['tsconfig.json', 'tsconfig.base.json', 'tsconfig.app.json']);
  if (hasTsMarker || npmDeps.has('typescript') || hasDepPrefix(npmDeps, '@types/') || hasExtensionInShallowDirs(projectRoot, ['.ts', '.tsx', '.mts', '.cts'])) {
    stacks.push('typescript');
  }
  if (hasAnyFile(projectRoot, ['pyproject.toml', 'requirements.txt', 'requirements-dev.txt', 'Pipfile', 'setup.py']) || hasExtensionInShallowDirs(projectRoot, ['.py'])) {
    stacks.push('python');
  }
  if (hasAnyFile(projectRoot, ['go.mod', 'go.work']) || hasExtensionInShallowDirs(projectRoot, ['.go'])) {
    stacks.push('go');
  }
  if (hasAnyFile(projectRoot, ['Cargo.toml', 'src-tauri/Cargo.toml']) || hasExtensionInShallowDirs(projectRoot, ['.rs'])) {
    stacks.push('rust');
  }

  const hasUi = frameworks.length > 0 || hasAnyFile(projectRoot, ['DESIGN.md', 'UX.md', 'index.html', 'src/index.html', 'public/index.html']);
  return { stacks, frameworks, hasUi };
}
