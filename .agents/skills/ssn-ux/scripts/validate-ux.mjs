#!/usr/bin/env node
/**
 * Zero-dependency offline validator for 12-section UX.md v1 specifications.
 * Exports validateUxDocument(content) and validateUxFile(filePath).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SECTIONS_1_12 = Array.from({ length: 12 }, (_, idx) => idx + 1);
const SECTIONS_0_11 = Array.from({ length: 12 }, (_, idx) => idx);
const REQUIRED_STATES = ['loading', 'empty', 'error', 'populated'];
const RECOMMENDED_KEY_GROUPS = [['title', 'project'], ['version', 'spec_version'], ['status', 'archetype', 'platform_profile']];
const FILE_EXT_RE = /\.(?:m?js|cjs|ts|tsx|jsx|json|md|html|css|svg|png|jpe?g|webp|pdf|yaml|yml|toml|txt|sql)$/i;
const ROUTE_RE = /(^|[\s`("'[|,])(\/[a-zA-Z0-9._~:/\[\]{}-]*)(?=$|[\s`)"'|,;.?!])/g;

const sharedParsers = await import('../../../lib/ssn-parsers.mjs').catch(() => null);

function fallbackParseFrontmatter(raw) {
  const normalized = String(raw ?? '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---(?:\n|$)/);
  if (!match) return { ok: false, data: {}, body: normalized, errors: ['Missing YAML frontmatter block delimited by --- lines.'] };
  const data = {};
  const errors = [];
  const seen = new Set();
  for (const [idx, line] of match[1].split('\n').entries()) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const colon = trimmed.indexOf(':');
    if (colon <= 0) {
      errors.push(`Frontmatter line ${idx + 1}: expected key: value syntax.`);
      continue;
    }
    const key = trimmed.slice(0, colon).trim();
    const val = trimmed.slice(colon + 1).trim();
    if (seen.has(key)) errors.push(`Frontmatter line ${idx + 1}: duplicate key "${key}".`);
    seen.add(key);
    const quoted = (val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"));
    if (/^[|>]-?$/.test(val)) errors.push(`Frontmatter line ${idx + 1}: block scalar not allowed for "${key}".`);
    else if (!quoted && (val.startsWith('@') || val.startsWith('`'))) errors.push(`Frontmatter line ${idx + 1}: quote value starting with @ or backtick for "${key}".`);
    else if (!quoted && val.includes(': ')) errors.push(`Frontmatter line ${idx + 1}: quote value containing ": " for "${key}".`);
    data[key] = quoted ? val.slice(1, -1) : val;
  }
  return { ok: errors.length === 0, data, body: normalized.slice(match[0].length), errors };
}

const parseFrontmatter = (raw) =>
  sharedParsers?.parseFrontmatterStrict ? sharedParsers.parseFrontmatterStrict(raw) : fallbackParseFrontmatter(raw);

function stripFencedCode(markdown) {
  const out = [];
  let fenceChar = '';
  for (const line of markdown.split('\n')) {
    const fence = line.match(/^\s*(`{3,}|~{3,})/);
    if (fence) {
      if (!fenceChar) fenceChar = fence[1][0];
      else if (fence[1][0] === fenceChar) fenceChar = '';
      out.push('');
      continue;
    }
    out.push(fenceChar ? '' : line);
  }
  return out.join('\n');
}

function extractSections(bodyNoFences) {
  const sections = new Map();
  const order = [];
  const duplicates = [];
  let current = null;
  for (const line of bodyNoFences.split('\n')) {
    const heading = line.match(/^##\s+(\d+)\.\s+(.+?)\s*$/);
    if (heading) {
      const num = Number.parseInt(heading[1], 10);
      order.push(num);
      if (sections.has(num)) duplicates.push(num);
      else sections.set(num, { num, title: heading[2], lines: [] });
      current = num;
    } else if (/^##\s+/.test(line)) {
      current = null;
    } else if (current !== null && sections.has(current)) {
      sections.get(current).lines.push(line);
    }
  }
  return { sections, order, duplicates };
}

function extractRoutes(text) {
  const routes = new Set();
  for (const line of text.replace(/https?:\/\/\S+/gi, ' ').split('\n')) {
    if (line.includes('://')) continue;
    for (const match of line.matchAll(ROUTE_RE)) {
      const candidate = match[2];
      if (!candidate || candidate.startsWith('//') || candidate.startsWith('/.') || candidate.startsWith('/api/')) continue;
      if (/^\/[0-9]+\/[0-9]+$/.test(candidate) || FILE_EXT_RE.test(candidate)) continue;
      const normalized = candidate.length > 1 ? candidate.replace(/\/+$/, '') : '/';
      if (/^\/(?:[a-zA-Z0-9._~:\[\]{}-]+\/?)*$/.test(normalized)) routes.add(normalized);
    }
  }
  return routes;
}

export function validateUxDocument(content) {
  const errors = [];
  const warnings = [];
  if (typeof content !== 'string' || content.trim().length === 0) {
    return { ok: false, errors: ['UX document content is empty.'], warnings, sectionsFound: [] };
  }

  const fm = parseFrontmatter(content);
  if (!fm.ok) errors.push(...fm.errors);
  else {
    for (const group of RECOMMENDED_KEY_GROUPS) {
      if (!group.some((k) => fm.data[k] !== undefined && String(fm.data[k]).trim() !== '')) {
        warnings.push(`Recommended frontmatter key (${group.join(' or ')}) is missing or empty.`);
      }
    }
  }

  const bodyClean = stripFencedCode(fm.body || content.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'));
  const { sections, order, duplicates } = extractSections(bodyClean);
  const sectionsFound = [...sections.keys()].sort((a, b) => a - b);

  const isZeroIndexed = sections.has(0) && !sections.has(12);
  const requiredSections = isZeroIndexed ? SECTIONS_0_11 : SECTIONS_1_12;
  for (const num of requiredSections) if (!sections.has(num)) errors.push(`Missing required section: ## ${num}.`);
  for (const dup of [...new Set(duplicates)]) warnings.push(`Duplicate heading number detected: ## ${dup}.`);
  for (let i = 1; i < order.length; i += 1) {
    if (order[i] < order[i - 1]) {
      warnings.push(`Section ## ${order[i]} appears out of order after ## ${order[i - 1]}.`);
      break;
    }
  }

  const sec6Text = sections.has(6) ? sections.get(6).lines.join('\n') : '';
  const sec6Lower = sec6Text.toLowerCase();
  const docLower = bodyClean.toLowerCase();
  for (const st of REQUIRED_STATES) {
    const re = new RegExp(`\\b${st}\\b`);
    if (sections.has(6) && re.test(sec6Lower)) continue;
    if (sections.has(6) && re.test(docLower)) warnings.push(`4-state matrix state "${st}" appears outside section ## 6.`);
    else if (!re.test(docLower)) errors.push(`4-state view matrix is missing required state "${st}".`);
  }
  if (sections.has(6) && !sec6Text.includes('|')) {
    warnings.push('Section ## 6 has no Markdown table; a route x state table is recommended.');
  }

  const routeSec = isZeroIndexed ? 4 : 2;
  const refSecs = isZeroIndexed ? [3, 6] : [5, 6];
  const declaredRoutes = sections.has(routeSec) ? extractRoutes(sections.get(routeSec).lines.join('\n')) : new Set();
  if (sections.has(routeSec) && declaredRoutes.size === 0) warnings.push(`Section ## ${routeSec} declares no leading-slash routes.`);
  const refText = refSecs.filter((n) => sections.has(n)).map((n) => sections.get(n).lines.join('\n')).join('\n');
  for (const route of extractRoutes(refText)) {
    if (declaredRoutes.size > 0 && !declaredRoutes.has(route)) {
      warnings.push(`Route "${route}" referenced in sections ## ${refSecs.join('/## ')} is not declared in section ## ${routeSec}.`);
    }
  }

  return { ok: errors.length === 0, errors, warnings, sectionsFound };
}

export function validateUxFile(filePath) {
  const normalizedPath = String(filePath ?? '').replace(/\\/g, '/');
  if (!normalizedPath) return { ok: false, errors: ['File path is required.'], warnings: [], sectionsFound: [] };
  try {
    if (fs.lstatSync(filePath).isSymbolicLink()) {
      return { ok: false, errors: [`Refusing to follow symlink: ${normalizedPath}`], warnings: [], sectionsFound: [] };
    }
    return validateUxDocument(fs.readFileSync(filePath, 'utf8'));
  } catch (err) {
    return { ok: false, errors: [`Unable to read "${normalizedPath}": ${err.message}`], warnings: [], sectionsFound: [] };
  }
}

function runCli(argv) {
  const args = argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    console.log('Usage: node validate-ux.mjs <path-to-UX.md> [--json] [--strict]');
    return 0;
  }
  const asJson = args.includes('--json');
  const strict = args.includes('--strict');
  const fileArg = args.find((item) => !item.startsWith('-'));
  if (!fileArg) {
    console.error('Error: missing path to UX.md file. Use --help for usage.');
    return 2;
  }
  const result = validateUxFile(fileArg);
  const pass = result.ok && (!strict || result.warnings.length === 0);
  if (asJson) console.log(JSON.stringify(result, null, 2));
  else {
    console.log(`${pass ? 'PASS' : 'FAIL'}: ${fileArg.replace(/\\/g, '/')} (${result.sectionsFound.length}/12 sections)`);
    for (const err of result.errors) console.error(`  error: ${err}`);
    for (const warn of result.warnings) console.warn(`  warning: ${warn}`);
  }
  return pass ? 0 : 1;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) process.exitCode = runCli(process.argv);
