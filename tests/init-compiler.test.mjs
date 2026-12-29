// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SolidStateNetwork

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { copyDirSync, runGit } from '../.agents/lib/ssn-fs.mjs';
import { SUPPORTED_HARNESSES, compileHarnesses } from '../.agents/lib/ssn-harness-compiler.mjs';
import { checkManagedDrift, readInstallState } from '../.agents/lib/ssn-install-state.mjs';
import { parseFrontmatterStrict, parseJsonNoDuplicates } from '../.agents/lib/ssn-parsers.mjs';
import { detectProjectStack } from '../.agents/lib/ssn-project-detect.mjs';
import { BUNDLED_SKILLS, runDoctor, runInit } from '../init-project.mjs';
import { REQUIRED_FILES } from '../verify-governance.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function createIsolatedWorkspace() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ssn-init-test-'));
  for (const rel of REQUIRED_FILES) {
    const src = path.join(REPO_ROOT, ...rel.split('/'));
    const dst = path.join(tmp, ...rel.split('/'));
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
  }
  for (const dir of ['.agents/agents', '.agents/stacks', '.agents/roles', '.agents/skills', '.agents/hooks']) {
    copyDirSync(path.join(REPO_ROOT, ...dir.split('/')), path.join(tmp, ...dir.split('/')));
  }
  fs.copyFileSync(path.join(REPO_ROOT, '.gitignore'), path.join(tmp, '.gitignore'));
  return tmp;
}

test('detectProjectStack identifies TypeScript, Python, Go, Rust, and UI frameworks accurately', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ssn-detect-'));
  try {
    assert.deepEqual(detectProjectStack(tmp), { stacks: [], frameworks: [], hasUi: false });

    fs.writeFileSync(path.join(tmp, 'tsconfig.json'), '{}\n', 'utf8');
    fs.writeFileSync(path.join(tmp, 'pyproject.toml'), '[project]\nname = "svc"\n', 'utf8');
    fs.writeFileSync(path.join(tmp, 'go.mod'), 'module example.com/svc\ngo 1.23\n', 'utf8');
    fs.writeFileSync(path.join(tmp, 'Cargo.toml'), '[package]\nname = "app"\n[dependencies]\ntauri = "2.0"\n', 'utf8');
    fs.writeFileSync(path.join(tmp, 'package.json'), JSON.stringify({
      dependencies: { react: '19.0.0', next: '15.0.0', astro: '5.0.0' },
      devDependencies: { svelte: '5.0.0', vue: '3.5.0' },
    }), 'utf8');

    const det = detectProjectStack(tmp);
    assert.deepEqual(det.stacks, ['typescript', 'python', 'go', 'rust']);
    assert.deepEqual(det.frameworks, ['react', 'nextjs', 'astro', 'vue', 'svelte', 'tauri']);
    assert.equal(det.hasUi, true);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('compileHarnesses projects 11 subagents, stack rules, and hooks across all 6 harnesses', () => {
  const tmp = createIsolatedWorkspace();
  try {
    fs.mkdirSync(path.join(tmp, '.claude'), { recursive: true });
    fs.writeFileSync(path.join(tmp, '.claude', 'settings.json'), JSON.stringify({
      permissions: { allow: ['Read'] },
      hooks: { Stop: [{ hooks: [{ type: 'command', command: 'echo custom-stop' }] }] },
    }, null, 2), 'utf8');

    const res = compileHarnesses(tmp, { harnesses: SUPPORTED_HARNESSES, stacks: 'ts' });
    assert.equal(res.compiledAgents.length, 11);
    assert.deepEqual(res.compiledStacks, ['typescript']);
    assert.equal(res.skippedUserFiles.length, 0);

    // Codex read-only vs workspace-write sandboxes
    assert.match(fs.readFileSync(path.join(tmp, '.codex/agents/ssn-explorer.toml'), 'utf8'), /sandbox_mode = "read-only"/);
    assert.match(fs.readFileSync(path.join(tmp, '.codex/agents/ssn-tdd-guide.toml'), 'utf8'), /sandbox_mode = "workspace-write"/);
    assert.match(fs.readFileSync(path.join(tmp, '.codex/config.toml'), 'utf8'), /multi_agent = true/);

    // Antigravity trigger: glob, Cursor globs, Copilot applyTo
    const agyRule = parseFrontmatterStrict(fs.readFileSync(path.join(tmp, '.agents/rules/stack-typescript.md'), 'utf8'));
    assert.equal(agyRule.ok, true);
    assert.equal(agyRule.data.trigger, 'glob');

    const cursorRule = parseFrontmatterStrict(fs.readFileSync(path.join(tmp, '.cursor/rules/stack-typescript.mdc'), 'utf8'));
    assert.equal(cursorRule.ok, true);
    assert.equal(cursorRule.data.alwaysApply, false);

    const copilotRule = parseFrontmatterStrict(fs.readFileSync(path.join(tmp, '.github/instructions/stack-typescript.instructions.md'), 'utf8'));
    assert.equal(copilotRule.ok, true);
    assert.match(copilotRule.data.applyTo, /\*\*\/\*\.astro/);

    const copilotAgent = parseFrontmatterStrict(fs.readFileSync(path.join(tmp, '.github/agents/ssn-architect.md'), 'utf8'));
    assert.deepEqual(Object.keys(copilotAgent.data).sort(), ['description', 'name']);

    // OpenCode V2 ESM plugin syntax & subagent permissions
    execFileSync(process.execPath, ['--check', path.join(tmp, '.opencode/plugins/ssn-hooks.mjs')], { windowsHide: true });
    const ocReviewer = parseFrontmatterStrict(fs.readFileSync(path.join(tmp, '.opencode/agents/ssn-code-reviewer.md'), 'utf8'));
    assert.equal(ocReviewer.data.permission.edit, 'deny');
    assert.equal(ocReviewer.data.permission.bash, 'ask');

    // Claude settings merge preserved user permissions and foreign Stop hook
    const claudeCfg = parseJsonNoDuplicates(fs.readFileSync(path.join(tmp, '.claude/settings.json'), 'utf8'));
    assert.deepEqual(claudeCfg.permissions, { allow: ['Read'] });
    assert.equal(claudeCfg.hooks.Stop.length, 2);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('runInit, runDoctor, user-edit ownership guard, --repair, worktree hook chaining, and --clean round-trip', () => {
  const tmp = createIsolatedWorkspace();
  const wtDir = `${tmp}-wt`;
  try {
    assert.equal(runGit(tmp, ['init', '-b', 'main']).ok, true);
    assert.equal(runGit(tmp, ['config', 'user.email', 'ci@solidstate.network']).ok, true);
    assert.equal(runGit(tmp, ['config', 'user.name', 'SSN CI']).ok, true);
    fs.writeFileSync(path.join(tmp, 'init-stub.txt'), 'seed\n', 'utf8');
    assert.equal(runGit(tmp, ['add', 'init-stub.txt']).ok, true);
    assert.equal(runGit(tmp, ['commit', '-m', 'seed']).ok, true);

    const hooksDir = path.resolve(tmp, runGit(tmp, ['rev-parse', '--git-path', 'hooks']).stdout.trim());
    fs.mkdirSync(hooksDir, { recursive: true });
    fs.writeFileSync(path.join(hooksDir, 'pre-commit'), '#!/bin/sh\necho custom-check\n', 'utf8');

    assert.equal(runGit(tmp, ['worktree', 'add', '-b', 'feat-wt', wtDir]).ok, true);
    for (const rel of REQUIRED_FILES) {
      const dst = path.join(wtDir, ...rel.split('/'));
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.copyFileSync(path.join(tmp, ...rel.split('/')), dst);
    }
    for (const dir of ['.agents/agents', '.agents/stacks', '.agents/roles', '.agents/skills', '.agents/hooks']) {
      copyDirSync(path.join(tmp, ...dir.split('/')), path.join(wtDir, ...dir.split('/')));
    }

    const initRes = runInit({ root: wtDir, stack: 'ts', harnesses: 'all', skipTools: true });
    assert.equal(initRes.mode, 'init');
    assert.equal(initRes.hookInstalled, true);
    assert.equal(initRes.mirrored, BUNDLED_SKILLS.length);
    const hookContent = fs.readFileSync(path.join(hooksDir, 'pre-commit'), 'utf8');
    assert.match(hookContent, /custom-check/);
    assert.match(hookContent, /node verify-governance\.mjs/);

    const docOk = runDoctor(wtDir);
    assert.equal(docOk.ok, true);
    assert.equal(docOk.sqlite, true);
    assert.equal(docOk.claudeParity, true);

    // Simulate user editing a projected file -> drift detected & skipped without force
    const targetAgent = path.join(wtDir, '.cursor/agents/ssn-planner.md');
    fs.appendFileSync(targetAgent, '\nCustom team note\n', 'utf8');
    assert.deepEqual(checkManagedDrift(wtDir).drifted, ['.cursor/agents/ssn-planner.md']);
    assert.equal(runDoctor(wtDir).ok, false);

    const reinit = runInit({ root: wtDir, stack: 'ts', harnesses: 'all' });
    assert.deepEqual(reinit.compiled.skippedUserFiles, ['.cursor/agents/ssn-planner.md']);

    // --repair restores managed content cleanly
    const repaired = runInit({ root: wtDir, repair: true });
    assert.equal(repaired.mode, 'repair');
    assert.equal(runDoctor(wtDir).ok, true);

    // --clean removes generated projections while keeping canonical .agents sources
    const cleaned = runInit({ root: wtDir, clean: true });
    assert.equal(cleaned.mode, 'clean');
    assert.ok(cleaned.removed.length > 0);
    assert.equal(readInstallState(wtDir), null);
    assert.equal(fs.existsSync(path.join(wtDir, '.agents/agents/ssn-explorer.md')), true);
    assert.equal(fs.existsSync(path.join(wtDir, '.agents/stacks/typescript.md')), true);
    assert.equal(fs.existsSync(path.join(wtDir, '.agents/hooks.json')), true);
    assert.equal(fs.existsSync(path.join(wtDir, '.agents/skills/ssn-dev/SKILL.md')), true);
  } finally {
    try { runGit(tmp, ['worktree', 'remove', '--force', wtDir]); } catch { /* ignore */ }
    fs.rmSync(wtDir, { recursive: true, force: true });
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
