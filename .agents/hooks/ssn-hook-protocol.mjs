#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SolidStateNetwork

import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const MAX_HOOK_STDIN_BYTES = 1024 * 1024;
export const DEFAULT_IDLE_TIMEOUT_MS = 2000;
export const VALID_HOOK_PROFILES = Object.freeze(['off', 'minimal', 'standard', 'strict']);
export const VALID_MODES = Object.freeze(['dev', 'review', 'research']);

const AGY_WRITE = new Set(['write_to_file', 'write_file', 'create_file']);
const AGY_EDIT = new Set(['replace_file_content', 'multi_replace_file_content', 'edit_file']);
const CLAUDE_EDIT = new Set(['edit', 'multiedit', 'notebookedit']);

export function resolveWorkspaceRoot(candidateCwd, moduleUrl = import.meta.url) {
  if (typeof candidateCwd === 'string' && candidateCwd.trim()) {
    const resolved = path.resolve(candidateCwd.trim());
    return path.basename(resolved) === '.agents' ? path.dirname(resolved) : resolved;
  }
  return path.resolve(path.dirname(fileURLToPath(moduleUrl)), '..', '..');
}

export function readBoundedStdin(stream = process.stdin, { maxBytes = MAX_HOOK_STDIN_BYTES, idleTimeoutMs = DEFAULT_IDLE_TIMEOUT_MS } = {}) {
  return new Promise((resolve) => {
    if (!stream || stream.readableEnded || stream.destroyed) {
      resolve({ raw: '', truncated: false, timedOut: false });
      return;
    }
    const chunks = [];
    let total = 0;
    let truncated = false;
    let timedOut = false;
    let settled = false;
    let timer = null;

    const finish = () => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      stream.removeListener('data', onData);
      stream.removeListener('end', finish);
      stream.removeListener('error', finish);
      stream.removeListener('close', finish);
      resolve({ raw: Buffer.concat(chunks, total).toString('utf8'), truncated, timedOut });
    };
    const arm = () => {
      if (timer) clearTimeout(timer);
      if (idleTimeoutMs > 0) {
        timer = setTimeout(() => { timedOut = true; finish(); }, idleTimeoutMs);
        if (typeof timer.unref === 'function') timer.unref();
      }
    };
    const onData = (chunk) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), 'utf8');
      if (total + buf.length > maxBytes) {
        const keep = Math.max(0, maxBytes - total);
        if (keep > 0) { chunks.push(buf.subarray(0, keep)); total += keep; }
        truncated = true;
        finish();
        return;
      }
      chunks.push(buf);
      total += buf.length;
      arm();
    };
    stream.on('data', onData);
    stream.once('end', finish);
    stream.once('error', finish);
    stream.once('close', finish);
    arm();
  });
}

export function writeAndExit({ stdout = '', stderr = '', exitCode = 0 } = {}) {
  process.exitCode = exitCode;
  let pending = 1;
  const done = () => { if (--pending === 0) process.exit(exitCode); };
  if (stderr) { pending++; process.stderr.write(stderr.endsWith('\n') ? stderr : `${stderr}\n`, done); }
  if (stdout) { pending++; process.stdout.write(stdout, done); }
  done();
}

export function resolveHookRuntime(env = process.env, argv = process.argv.slice(2)) {
  let harness = String(env.SSN_HOOK_HARNESS || 'claude').trim().toLowerCase();
  let eventName = '';
  for (let i = 0; i < argv.length; i++) {
    const arg = String(argv[i] || '');
    if (arg.startsWith('--harness=')) harness = arg.slice(10).trim().toLowerCase();
    else if (arg === '--harness' && argv[i + 1]) harness = String(argv[++i]).trim().toLowerCase();
    else if (arg.startsWith('--event=')) eventName = arg.slice(8).trim();
    else if (arg === '--event' && argv[i + 1]) eventName = String(argv[++i]).trim();
  }
  const enabledRaw = String(env.SSN_HOOKS_ENABLED ?? 'true').trim().toLowerCase();
  const rawProf = String(env.SSN_HOOK_PROFILE || 'standard').trim().toLowerCase();
  const profile = ['0', 'false', 'no', 'off'].includes(enabledRaw) ? 'off' : (VALID_HOOK_PROFILES.includes(rawProf) ? rawProf : 'standard');
  const rawMode = String(env.SSN_MODE || 'dev').trim().toLowerCase();
  const mode = VALID_MODES.includes(rawMode) ? rawMode : 'dev';
  const role = String(env.SSN_ROLE || 'developer').trim().toLowerCase() || 'developer';
  const disabledHooks = new Set(String(env.SSN_DISABLED_HOOKS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean));
  return { harness: harness === 'antigravity' ? 'antigravity' : 'claude', eventName, profile, mode, role, disabledHooks };
}

export function isHookActive(hookId, { profile = 'standard', allowedProfiles = ['minimal', 'standard', 'strict'], disabledHooks = new Set() } = {}) {
  if (profile === 'off') return false;
  const id = String(hookId || '').trim().toLowerCase();
  return !(id && disabledHooks instanceof Set && disabledHooks.has(id)) && allowedProfiles.includes(profile);
}

export function normalizeHookInput(rawEvent, harness = 'claude') {
  const ev = rawEvent && typeof rawEvent === 'object' && !Array.isArray(rawEvent) ? rawEvent : {};
  if (ev.kind && Array.isArray(ev.targetPaths)) return ev;
  const isAgy = harness === 'antigravity' || Boolean(ev.toolCall || ev.conversationId || ev.workspacePaths);
  if (isAgy) {
    const tc = ev.toolCall && typeof ev.toolCall === 'object' ? ev.toolCall : {};
    const args = tc.args && typeof tc.args === 'object' ? tc.args : {};
    const toolName = String(tc.name || '');
    const low = toolName.toLowerCase();
    const kind = low === 'run_command' ? 'shell' : AGY_WRITE.has(low) ? 'write' : AGY_EDIT.has(low) ? 'edit' : 'other';
    const fileTarget = args.TargetFile || args.Path || args.file_path || args.path || '';
    const cwd = resolveWorkspaceRoot(args.Cwd || ev.cwd || (Array.isArray(ev.workspacePaths) ? ev.workspacePaths[0] : ''));
    return {
      harness: 'antigravity', toolName, kind, command: String(args.CommandLine || args.command || ''),
      targetPaths: fileTarget ? [String(fileTarget)] : [], cwd, sessionId: String(ev.conversationId || ''),
      stopLoopActive: ev.continuationActive === true || ev.fullyIdle === false,
    };
  }
  const toolName = String(ev.tool_name || ev.toolName || '');
  const low = toolName.toLowerCase();
  const ti = (ev.tool_input || ev.toolInput) && typeof (ev.tool_input || ev.toolInput) === 'object' ? (ev.tool_input || ev.toolInput) : {};
  const kind = (low === 'bash' || low === 'powershell' || low === 'shell') ? 'shell' : low === 'write' ? 'write' : CLAUDE_EDIT.has(low) ? 'edit' : 'other';
  const edits = Array.isArray(ti.edits) ? ti.edits.map((e) => e?.file_path || e?.filePath).filter(Boolean) : [];
  const primary = ti.file_path || ti.filePath || ti.notebook_path || ti.path || '';
  const targetPaths = [...new Set([primary, ...edits].filter((p) => typeof p === 'string' && p.trim()))];
  return {
    harness: 'claude', toolName, kind, command: String(ti.command || ''), targetPaths,
    cwd: resolveWorkspaceRoot(ev.cwd || ''), sessionId: String(ev.session_id || ev.sessionId || ''),
    stopLoopActive: ev.stop_hook_active === true,
  };
}

export function formatPreToolResponse(result = {}, harness = 'claude') {
  const denied = result.decision === 'deny' || result.action === 'deny';
  const reason = String(result.reason || (denied ? 'Blocked by SSN guardrail.' : '')).trim();
  if (harness === 'antigravity') {
    return { stdout: JSON.stringify(denied ? { decision: 'deny', reason } : (reason ? { decision: 'allow', reason } : { decision: 'allow' })), stderr: '', exitCode: 0 };
  }
  if (denied) return { stdout: '', stderr: `[SSN Hook] ${reason}\n`, exitCode: 2 };
  if (result.context) return { stdout: JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', additionalContext: String(result.context) } }), stderr: '', exitCode: 0 };
  return { stdout: '', stderr: '', exitCode: 0 };
}

export function formatLifecycleResponse(eventName, payload = {}, harness = 'claude') {
  if (eventName === 'SessionStart') {
    const ctx = String(payload.context || '').trim();
    if (harness === 'antigravity') return { stdout: JSON.stringify(ctx ? { injectSteps: [{ systemMessage: { systemMessage: ctx } }] } : {}), stderr: '', exitCode: 0 };
    return { stdout: ctx ? JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: ctx } }) : '', stderr: '', exitCode: 0 };
  }
  const cont = payload.continueLoop === true;
  const reason = String(payload.reason || 'Resolve reported workspace hygiene issues before stopping.').trim();
  if (harness === 'antigravity') return { stdout: JSON.stringify(cont ? { decision: 'continue', reason } : { decision: 'allow' }), stderr: '', exitCode: 0 };
  return { stdout: cont ? JSON.stringify({ decision: 'block', reason }) : '', stderr: '', exitCode: 0 };
}
