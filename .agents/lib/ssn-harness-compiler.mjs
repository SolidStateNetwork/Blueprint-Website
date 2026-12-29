// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SolidStateNetwork
import fs from 'node:fs';
import path from 'node:path';
import { parseFrontmatterStrict } from './ssn-parsers.mjs';
import { SUPPORTED_STACKS, detectProjectStack } from './ssn-project-detect.mjs';
import { normalizeRoles } from './ssn-roles.mjs';
import {
  isProtectedRepoPath, normalizeRelPath, readInstallState,
  sha256Text, writeInstallState, writeManagedFile,
} from './ssn-install-state.mjs';

export const SUPPORTED_HARNESSES = Object.freeze(['claude', 'codex', 'opencode', 'antigravity', 'cursor', 'copilot']);

const STACK_ALIASES = Object.freeze({ ts: 'typescript', typescript: 'typescript', py: 'python', python: 'python', go: 'go', golang: 'go', rs: 'rust', rust: 'rust' });
const CLAUDE_TOOL_MAP = Object.freeze({ read: ['Read'], search: ['Grep', 'Glob'], edit: ['Edit', 'Write'], shell: ['Bash'], shell_readonly: ['Bash'] });

const OPENCODE_HOOK_PLUGIN = `// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SolidStateNetwork
import { evaluatePreTool } from '../../.agents/hooks/ssn-pre-tool.mjs';

export default {
  id: 'ssn-hooks',
  async setup(ctx) {
    if (typeof ctx?.tool?.hook !== 'function') return () => {};
    const sub = await ctx.tool.hook('execute.before', async (event) => {
      const raw = String(event?.tool ?? event?.name ?? '');
      const toolName = raw === 'shell' ? 'Bash' : raw === 'write' ? 'Write' : raw === 'edit' ? 'Edit' : raw;
      const res = evaluatePreTool({ toolName, toolInput: event?.input ?? event?.args ?? {} }, { root: ctx?.location?.directory || process.cwd() });
      if (res?.decision === 'deny') throw new Error(res.reason || 'Blocked by SSN PreToolUse guard');
    });
    return () => sub?.dispose?.();
  },
};
`;

export function projectClaudeSkillMarkdown(rawMd) {
  const src = String(rawMd ?? '');
  const parsed = parseFrontmatterStrict(src);
  if (!parsed.ok || String(parsed.data.invocation || 'model').trim().toLowerCase() !== 'user') return src;
  const match = src.match(/^---(\r?\n)([\s\S]*?)\r?\n---(\r?\n|$)/);
  if (!match) return src;
  const eol = match[1];
  const kept = match[2].split(/\r?\n/).filter((line) => !/^(?:invocation|disable-model-invocation)\s*:/.test(line.trim()));
  return `---${eol}${[...kept, 'disable-model-invocation: true'].join(eol)}${eol}---${match[3]}${src.slice(match[0].length)}`;
}

function collectUserInvokedSkills(root) {
  const skillsDir = path.join(root, '.agents', 'skills');
  if (!fs.existsSync(skillsDir)) return [];
  const names = [];
  for (const entry of fs.readdirSync(skillsDir, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
    const mdPath = path.join(skillsDir, entry.name, 'SKILL.md');
    if (!fs.existsSync(mdPath) || fs.lstatSync(mdPath).isSymbolicLink()) continue;
    const parsed = parseFrontmatterStrict(fs.readFileSync(mdPath, 'utf8'));
    if (parsed.ok && String(parsed.data.invocation || 'model').trim().toLowerCase() === 'user') names.push(String(parsed.data.name || entry.name));
  }
  return names.sort();
}

function toList(val) {
  if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
  return typeof val === 'string' && val.trim() ? val.replace(/^\[|\]$/g, '').split(',').map((s) => s.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean) : [];
}

function normalizeHarnesses(selection) {
  const tokens = (Array.isArray(selection) ? selection : String(selection || 'all').split(',')).map((s) => String(s).trim().toLowerCase()).filter(Boolean);
  if (tokens.length === 0 || tokens.includes('all') || tokens.includes('*')) return [...SUPPORTED_HARNESSES];
  for (const t of tokens) if (!SUPPORTED_HARNESSES.includes(t)) throw new Error(`Unsupported harness "${t}". Expected: ${SUPPORTED_HARNESSES.join(', ')}`);
  return SUPPORTED_HARNESSES.filter((id) => tokens.includes(id));
}

function normalizeStacks(root, stacksOpt) {
  if (!stacksOpt || stacksOpt === 'none') return [];
  if (stacksOpt === 'auto') return detectProjectStack(root).stacks;
  const tokens = (Array.isArray(stacksOpt) ? stacksOpt : String(stacksOpt).split(',')).map((s) => String(s).trim().toLowerCase()).filter(Boolean);
  if (tokens.includes('none')) return [];
  if (tokens.includes('auto')) return detectProjectStack(root).stacks;
  if (tokens.includes('all') || tokens.includes('*')) return [...SUPPORTED_STACKS];
  const resolved = new Set();
  for (const t of tokens) {
    if (!STACK_ALIASES[t]) throw new Error(`Unsupported stack pack "${t}". Expected: ${SUPPORTED_STACKS.join(', ')}`);
    resolved.add(STACK_ALIASES[t]);
  }
  return SUPPORTED_STACKS.filter((id) => resolved.has(id));
}

function loadMarkdownEntries(root, subDir, filterFn) {
  const dirPath = path.join(root, '.agents', subDir);
  if (!fs.existsSync(dirPath)) return [];
  return fs.readdirSync(dirPath).filter((f) => f.endsWith('.md') && filterFn(f)).sort().map((file) => {
    const parsed = parseFrontmatterStrict(fs.readFileSync(path.join(dirPath, file), 'utf8'));
    if (!parsed.ok) throw new Error(`Invalid frontmatter in .agents/${subDir}/${file}: ${parsed.errors.join('; ')}`);
    return { stem: file.slice(0, -3), data: parsed.data, body: parsed.body.replace(/^\r?\n/, '').trimEnd() };
  });
}

function renderCodexConfigToml(agents) {
  const blocks = ['[features]', 'multi_agent = true', '', '[agents]', 'max_threads = 6', 'max_depth = 1'];
  for (const a of agents) blocks.push('', `[agents.${a.name.replace(/[^A-Za-z0-9_]/g, '_')}]`, `description = ${JSON.stringify(a.description)}`, `config_file = ${JSON.stringify(`agents/${a.name}.toml`)}`);
  return `${blocks.join('\n')}\n`;
}

function upsertClaudeSettings(root, prevMap, { force }) {
  const relPath = '.claude/settings.json';
  const fullPath = path.join(root, '.claude', 'settings.json');
  const ssnHooks = {
    SessionStart: [{ hooks: [{ type: 'command', command: 'node .agents/hooks/ssn-lifecycle.mjs --event=SessionStart --harness=claude' }] }],
    PreToolUse: [{ matcher: 'Bash|Write|Edit|MultiEdit', hooks: [{ type: 'command', command: 'node .agents/hooks/ssn-pre-tool.mjs --harness=claude' }] }],
    Stop: [{ hooks: [{ type: 'command', command: 'node .agents/hooks/ssn-lifecycle.mjs --event=Stop --harness=claude' }] }],
  };
  if (!fs.existsSync(fullPath)) return writeManagedFile(root, relPath, `${JSON.stringify({ hooks: ssnHooks }, null, 2)}\n`, prevMap, { force: true, ownership: 'managed' });
  if (fs.lstatSync(fullPath).isSymbolicLink()) throw new Error(`Refusing symbolic link path: ${relPath}`);
  const raw = fs.readFileSync(fullPath, 'utf8');
  const prev = prevMap.get(relPath);
  if (prev && prev.sha256 !== sha256Text(raw) && !force && prev.ownership === 'managed') return { written: false, skipped: true, path: relPath, sha256: sha256Text(raw) };
  let parsed;
  try { parsed = JSON.parse(raw); } catch {
    if (!force) return { written: false, skipped: true, path: relPath, sha256: sha256Text(raw) };
    parsed = {};
  }
  const hasOtherTopKeys = Object.keys(parsed).some((k) => k !== 'hooks');
  const mergedHooks = { ...(parsed.hooks && typeof parsed.hooks === 'object' ? parsed.hooks : {}) };
  let hasForeignHooks = false;
  for (const [event, groups] of Object.entries(mergedHooks)) {
    if (!Array.isArray(groups)) continue;
    const foreign = groups.filter((g) => !Array.isArray(g?.hooks) || !g.hooks.some((h) => /\.agents\/hooks\/ssn-/.test(String(h?.command || ''))));
    if (foreign.length > 0) hasForeignHooks = true;
    mergedHooks[event] = [...foreign, ...(ssnHooks[event] || [])];
  }
  for (const [event, ssnGroups] of Object.entries(ssnHooks)) if (!Array.isArray(mergedHooks[event])) mergedHooks[event] = ssnGroups;
  parsed.hooks = mergedHooks;
  const ownership = hasOtherTopKeys || hasForeignHooks || prev?.ownership === 'merged-claude-settings' ? 'merged-claude-settings' : 'managed';
  const serialized = `${JSON.stringify(parsed, null, 2)}\n`;
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, serialized, 'utf8');
  return { written: serialized !== raw, skipped: false, path: relPath, sha256: sha256Text(serialized), ownership };
}

export function compileHarnesses(root = process.cwd(), { harnesses = SUPPORTED_HARNESSES, stacks = 'auto', roles = ['developer'], force = false } = {}) {
  const projectRoot = path.resolve(root);
  const activeHarnesses = normalizeHarnesses(harnesses);
  const selectedStacks = normalizeStacks(projectRoot, stacks);
  const activeRoles = normalizeRoles(roles);
  const userInvokedSkills = collectUserInvokedSkills(projectRoot);
  const prevState = readInstallState(projectRoot);
  const prevMap = new Map((prevState?.files || []).map((f) => [normalizeRelPath(f.path), f]));

  const agents = loadMarkdownEntries(projectRoot, 'agents', (f) => f.startsWith('ssn-')).map((e) => ({
    name: String(e.data.name || e.stem), description: String(e.data.description || ''),
    tier: String(e.data.tier || 'balanced'), tools: toList(e.data.tools), body: e.body,
  }));
  const stackPacks = loadMarkdownEntries(projectRoot, 'stacks', (f) => selectedStacks.includes(f.slice(0, -3))).map((e) => ({
    id: e.stem, description: String(e.data.description || ''), paths: toList(e.data.paths), body: e.body,
  }));

  const planned = [];
  const addPlan = (relPath, content) => planned.push({ relPath: normalizeRelPath(relPath), content });

  if (activeHarnesses.includes('claude')) {
    for (const a of agents) {
      const mapped = [...new Set(a.tools.flatMap((t) => CLAUDE_TOOL_MAP[t] || []))];
      const fm = ['---', `name: ${a.name}`, `description: ${JSON.stringify(a.description)}`, ...(mapped.length ? [`tools: ${mapped.join(', ')}`] : []), '---'];
      addPlan(`.claude/agents/${a.name}.md`, `${fm.join('\n')}\n\n${a.body}\n`);
    }
    for (const p of stackPacks) addPlan(`.claude/rules/stack-${p.id}.md`, `---\npaths:\n${p.paths.map((g) => `  - ${JSON.stringify(g)}`).join('\n')}\n---\n\n${p.body}\n`);
  }
  if (activeHarnesses.includes('codex')) {
    for (const a of agents) {
      const mode = a.tools.includes('edit') || a.tools.includes('shell') ? 'workspace-write' : 'read-only';
      addPlan(`.codex/agents/${a.name}.toml`, `sandbox_mode = ${JSON.stringify(mode)}\n\ndeveloper_instructions = """\n${a.body.replace(/\\/g, '\\\\').replace(/"""/g, '\\"\\"\\"')}\n"""\n`);
    }
    if (agents.length > 0) addPlan('.codex/config.toml', renderCodexConfigToml(agents));
    const policies = Object.fromEntries(userInvokedSkills.map((s) => [s, { allow_implicit_invocation: false }]));
    addPlan('.codex/skills-policy.json', `${JSON.stringify({ schemaVersion: 'ssn.codex-skills-policy.v1', userInvokedSkills, policies }, null, 2)}\n`);
  }
  if (activeHarnesses.includes('opencode')) {
    for (const a of agents) {
      const editPerm = a.tools.includes('edit') ? 'allow' : 'deny';
      const bashPerm = a.tools.includes('shell') || a.tools.includes('shell_readonly') ? 'ask' : 'deny';
      addPlan(`.opencode/agents/${a.name}.md`, `---\ndescription: ${JSON.stringify(a.description)}\nmode: subagent\npermission:\n  edit: ${editPerm}\n  bash: ${bashPerm}\n---\n\n${a.body}\n`);
    }
    addPlan('.opencode/plugins/ssn-hooks.mjs', OPENCODE_HOOK_PLUGIN);
  }
  if (activeHarnesses.includes('antigravity')) {
    for (const p of stackPacks) addPlan(`.agents/rules/stack-${p.id}.md`, `---\ndescription: ${JSON.stringify(p.description)}\ntrigger: glob\nglobs:\n${p.paths.map((g) => `  - ${JSON.stringify(g)}`).join('\n')}\n---\n\n${p.body}\n`);
  }
  if (activeHarnesses.includes('cursor')) {
    for (const a of agents) addPlan(`.cursor/agents/${a.name}.md`, `---\nname: ${a.name}\ndescription: ${JSON.stringify(a.description)}\nreadonly: ${!a.tools.includes('edit') && !a.tools.includes('shell')}\n---\n\n${a.body}\n`);
    for (const p of stackPacks) addPlan(`.cursor/rules/stack-${p.id}.mdc`, `---\ndescription: ${JSON.stringify(p.description)}\nglobs: ${JSON.stringify(p.paths)}\nalwaysApply: false\n---\n\n${p.body}\n`);
  }
  if (activeHarnesses.includes('copilot')) {
    for (const a of agents) addPlan(`.github/agents/${a.name}.md`, `---\nname: ${a.name}\ndescription: ${JSON.stringify(a.description)}\n---\n\n${a.body}\n`);
    for (const p of stackPacks) addPlan(`.github/instructions/stack-${p.id}.instructions.md`, `---\napplyTo: ${JSON.stringify(p.paths.join(','))}\n---\n\n${p.body}\n`);
  }

  const nextReceiptFiles = [], managedFiles = [], skippedUserFiles = [];
  const plannedSet = new Set(planned.map((p) => p.relPath));

  for (const item of planned) {
    const res = writeManagedFile(projectRoot, item.relPath, item.content, prevMap, { force });
    if (res.skipped) skippedUserFiles.push(item.relPath);
    else { nextReceiptFiles.push({ path: res.path, sha256: res.sha256, ownership: res.ownership }); managedFiles.push(res.path); }
  }
  if (activeHarnesses.includes('claude')) {
    plannedSet.add('.claude/settings.json');
    const claudeRes = upsertClaudeSettings(projectRoot, prevMap, { force });
    if (claudeRes.skipped) skippedUserFiles.push(claudeRes.path);
    else { nextReceiptFiles.push({ path: claudeRes.path, sha256: claudeRes.sha256, ownership: claudeRes.ownership }); managedFiles.push(claudeRes.path); }
  }
  for (const [oldPath, oldEntry] of prevMap.entries()) {
    if (plannedSet.has(oldPath) || isProtectedRepoPath(oldPath)) continue;
    const fullOld = path.join(projectRoot, ...oldPath.split('/'));
    if (!fs.existsSync(fullOld) || fs.lstatSync(fullOld).isSymbolicLink()) continue;
    if (force || sha256Text(fs.readFileSync(fullOld, 'utf8')) === oldEntry.sha256) fs.rmSync(fullOld, { force: true });
    else nextReceiptFiles.push(oldEntry);
  }

  writeInstallState(projectRoot, { updatedAt: new Date().toISOString(), harnesses: activeHarnesses, stacks: selectedStacks, roles: activeRoles, files: nextReceiptFiles });
  return { compiledAgents: agents.map((a) => a.name), compiledStacks: selectedStacks, harnesses: activeHarnesses, roles: activeRoles, userInvokedSkills, managedFiles: managedFiles.sort(), skippedUserFiles: skippedUserFiles.sort() };
}
