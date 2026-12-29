// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SolidStateNetwork

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { formatPreToolResponse } from '../.agents/hooks/ssn-hook-protocol.mjs';
import { handleSessionStart, handleStop, runLifecycleCli } from '../.agents/hooks/ssn-lifecycle.mjs';
import { evaluatePreTool } from '../.agents/hooks/ssn-pre-tool.mjs';
import { runGit } from '../.agents/lib/ssn-fs.mjs';
import {
  formatInstinctPromotion,
  getMemoryDoctor,
  openMemoryDb,
  readMemory,
  saveMemory,
  searchMemories,
  upsertInstinct,
} from '../.agents/lib/ssn-memory-db.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MCP_SCRIPT = path.join(REPO_ROOT, '.agents', 'mcp', 'ssn-memory-mcp.mjs');
const PRE_TOOL_SCRIPT = path.join(REPO_ROOT, '.agents', 'hooks', 'ssn-pre-tool.mjs');

function runNodeWithStdin(args, stdinText, env = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, {
      cwd: REPO_ROOT,
      env: { ...process.env, ...env },
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
    });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (d) => { stdout += d; });
    child.stderr.on('data', (d) => { stderr += d; });
    child.on('error', reject);
    child.on('close', (code) => resolve({ code, stdout, stderr }));
    child.stdin.end(stdinText);
  });
}

test('node:sqlite memory DB enforces WAL, FTS5 BM25 ranking, payload hygiene, and instinct promotion math', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ssn-mem-db-'));
  const db = openMemoryDb(tmp);
  try {
    const doc0 = getMemoryDoctor(db);
    assert.equal(doc0.ok, true);
    assert.equal(doc0.journalMode, 'wal');

    const saved = saveMemory(db, {
      kind: 'handoff',
      scope: 'project',
      title: 'SQLite WAL Migration Complete',
      body: 'Replaced file scans with indexed Porter FTS5 virtual tables and busy_timeout.',
      tags: ['sqlite', 'architecture'],
      sourceHarness: 'claude',
    });
    assert.equal(readMemory(db, saved.id).title, 'SQLite WAL Migration Complete');

    const hits = searchMemories(db, { query: 'indexed FTS5 tables' });
    assert.equal(hits.length, 1);
    assert.equal(hits[0].id, saved.id);
    assert.ok(hits[0].score > 0);

    // Reject secrets and unsafe Unicode in memory writes
    const fakeSecret = `${'sk-ant-'}${'z'.repeat(36)}`;
    assert.throws(() => saveMemory(db, { title: 'Leak', body: fakeSecret }), /secret pattern/i);
    assert.throws(() => saveMemory(db, { title: 'Tag', body: `x${String.fromCodePoint(0xE0045)}y` }), /unsafe Unicode/i);

    // Instinct confidence growth and contradiction floor
    let inst;
    for (let k = 0; k < 12; k++) {
      inst = upsertInstinct(db, {
        id: 'validate-boundaries',
        trigger: 'parsing external JSON payloads',
        action: 'reject duplicate keys and validate schema fail-closed',
        domain: 'security',
        outcome: 'confirm',
        evidence: `session-${k}`,
      });
    }
    assert.ok(inst.confidence >= 0.8);
    const promo = formatInstinctPromotion(db, 'validate-boundaries');
    assert.equal(promo.eligible, true);
    assert.equal(promo.targetFile, '.ai/05-patterns.md');
    assert.match(promo.markdown, /### Pattern: validate-boundaries/);

    const lowered = upsertInstinct(db, {
      id: 'validate-boundaries',
      trigger: 'parsing external JSON payloads',
      action: 'reject duplicate keys and validate schema fail-closed',
      domain: 'security',
      outcome: 'contradict',
    });
    assert.ok(lowered.confidence < inst.confidence);
  } finally {
    db.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('ssn-memory-mcp.mjs speaks clean stdio JSON-RPC 2.0 with zero stderr bytes', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ssn-mcp-stdio-'));
  try {
    const requests = [
      { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-11-25', clientInfo: { name: 'test', version: '1.0' } } },
      { jsonrpc: '2.0', method: 'notifications/initialized' },
      { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} },
      {
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: {
          name: 'memory_save',
          arguments: { kind: 'decision', scope: 'project', title: 'Offline MCP', body: 'Zero external runtime packages.', tags: ['mcp'] },
        },
      },
      { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'memory_search', arguments: { query: 'Offline runtime' } } },
      { jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'memory_doctor', arguments: {} } },
    ].map((m) => JSON.stringify(m)).join('\n') + '\n';

    const res = await runNodeWithStdin(
      ['--disable-warning=ExperimentalWarning', MCP_SCRIPT],
      requests,
      { SSN_MEMORY_ROOT: tmp },
    );
    assert.equal(res.code, 0);
    assert.equal(res.stderr, '');
    const frames = res.stdout.trim().split('\n').map((line) => JSON.parse(line));
    assert.equal(frames.length, 5);
    const toolNames = frames[1].result.tools.map((t) => t.name).sort();
    assert.deepEqual(toolNames, ['instinct_upsert', 'memory_doctor', 'memory_read', 'memory_save', 'memory_search']);
    assert.equal(frames[3].result.isError, undefined);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('PreToolUse, SessionStart, and Stop hooks enforce protocol parity across Claude, Antigravity, and OpenCode', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ssn-hooks-test-'));
  try {
    fs.writeFileSync(path.join(tmp, 'eslint.config.mjs'), 'export default [];\n', 'utf8');
    fs.writeFileSync(path.join(tmp, 'AGENTS.md'), '## 5. Dev profile\n- `high-risk`: `verify-governance.mjs`\n', 'utf8');
    fs.writeFileSync(path.join(tmp, 'verify-governance.mjs'), '// guard\n', 'utf8');

    // 1. Linter config-protection blocks modifying existing file, allows creating new file
    assert.equal(evaluatePreTool({ tool_name: 'Write', tool_input: { file_path: 'eslint.config.mjs' } }, { root: tmp }).decision, 'deny');
    assert.equal(evaluatePreTool({ tool_name: 'Write', tool_input: { file_path: 'biome.json' } }, { root: tmp }).decision, 'allow');
    assert.equal(evaluatePreTool({ tool_name: 'Edit', tool_input: { file_path: 'verify-governance.mjs' } }, { root: tmp, profile: 'strict' }).decision, 'deny');

    // 2. Shell guard blocks --no-verify, core.hooksPath, reset --hard, force-push main
    assert.equal(evaluatePreTool({ tool_name: 'Bash', tool_input: { command: 'git commit -m "x" --no-verify' } }, { root: tmp }).decision, 'deny');
    assert.equal(evaluatePreTool({ tool_name: 'Bash', tool_input: { command: 'git -c core.hooksPath=/tmp commit -m "x"' } }, { root: tmp }).decision, 'deny');
    assert.equal(evaluatePreTool({ tool_name: 'Bash', tool_input: { command: 'git push --force origin main' } }, { root: tmp }).decision, 'deny');
    assert.equal(evaluatePreTool({ tool_name: 'Bash', tool_input: { command: 'node --version' } }, { root: tmp }).decision, 'allow');

    // 3. Research mode blocks writes
    assert.equal(evaluatePreTool({ toolName: 'Write', toolInput: { filePath: 'src/a.mjs' } }, { root: tmp, mode: 'research' }).decision, 'deny');

    // 4. Antigravity ALWAYS exits 0 with JSON decision: deny (never exit 2 fail-open!), whereas Claude exits 2
    const agyFmt = formatPreToolResponse({ decision: 'deny', reason: 'blocked' }, 'antigravity');
    assert.equal(agyFmt.exitCode, 0);
    assert.equal(JSON.parse(agyFmt.stdout).decision, 'deny');

    const agySub = await runNodeWithStdin(
      [PRE_TOOL_SCRIPT, '--harness=antigravity'],
      JSON.stringify({ workspacePaths: [tmp], toolCall: { name: 'run_command', args: { CommandLine: 'git reset --hard HEAD~1' } } }),
    );
    assert.equal(agySub.code, 0);
    assert.equal(JSON.parse(agySub.stdout).decision, 'deny');

    const claudeSub = await runNodeWithStdin(
      [PRE_TOOL_SCRIPT, '--harness=claude'],
      JSON.stringify({ cwd: tmp, tool_name: 'Bash', tool_input: { command: 'git reset --hard HEAD~1' } }),
    );
    assert.equal(claudeSub.code, 2);

    // 5. SessionStart replay-guard & Stop loop-safe dirty-file hygiene scan
    const db = openMemoryDb(tmp);
    saveMemory(db, { kind: 'handoff', title: 'Next step', body: 'Finish tests cleanly.' });
    db.close();
    const startRes = await handleSessionStart({ root: tmp });
    assert.match(startRes.context, /HISTORICAL CONTEXT ONLY/);
    assert.ok(startRes.context.length <= 2000);

    runGit(tmp, ['init', '-b', 'main']);
    fs.writeFileSync(path.join(tmp, 'dirty.mjs'), `${['// TO', 'DO: implement later'].join('')}\n`, 'utf8');
    assert.equal(handleStop({ cwd: tmp, stop_hook_active: false }, { root: tmp }).continueLoop, true);
    assert.equal(handleStop({ cwd: tmp, stop_hook_active: true }, { root: tmp }).continueLoop, false);

    const cliStatus = await runLifecycleCli(['status'], { root: tmp });
    assert.equal(cliStatus.ok, true);
    assert.equal(cliStatus.memoryCount, 1);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
