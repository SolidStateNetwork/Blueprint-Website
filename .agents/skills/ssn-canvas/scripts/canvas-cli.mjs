#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SolidStateNetwork

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createCanvasServer, readTargetFileSafe } from './canvas-server.mjs';
import { compileDiagramSvg, parseDiagramSpec, renderDiagramHtml } from './diagram-svg.mjs';

const __filename = fileURLToPath(import.meta.url);

export function parseCanvasArgs(argv) {
  const opts = {
    command: 'pending',
    target: null,
    out: null,
    port: 4517,
    timeout: 120000,
    stateDir: path.join(os.tmpdir(), 'ssn-canvas'),
    ack: null,
    foreground: false,
    asJson: false,
    dryRun: false,
    help: false,
  };
  const args = [...argv];
  if (args[0] && !args[0].startsWith('-')) opts.command = args.shift();
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--help' || a === '-h') opts.help = true;
    else if (a === '--json') opts.asJson = true;
    else if (a === '--dry-run') opts.dryRun = true;
    else if (a === '--foreground') opts.foreground = true;
    else if (a === '--out') opts.out = args[++i];
    else if (a === '--port') opts.port = Number(args[++i]);
    else if (a === '--timeout') opts.timeout = Number(args[++i]);
    else if (a === '--state-dir') opts.stateDir = path.resolve(args[++i]);
    else if (a === '--ack') opts.ack = args[++i];
    else if (!a.startsWith('-') && !opts.target) opts.target = a;
    else throw new Error(`Unknown argument: ${a}`);
  }
  if (!['open', 'await', 'pending', 'stop', 'serve', 'render'].includes(opts.command)) {
    throw new Error(`Unsupported command: ${opts.command}`);
  }
  if (!Number.isInteger(opts.port) || opts.port < 0 || opts.port > 65535) {
    throw new Error(`Invalid --port value: ${opts.port}`);
  }
  return opts;
}

function loopbackRequest(port, method, reqPath, body = null) {
  return new Promise((resolve, reject) => {
    const raw = body ? JSON.stringify(body) : null;
    const req = http.request({
      host: '127.0.0.1',
      port,
      method,
      path: reqPath,
      headers: raw ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(raw) } : {},
    }, (res) => {
      let data = '';
      res.on('data', (c) => { data += c; });
      res.on('end', () => {
        try { resolve({ statusCode: res.statusCode, body: JSON.parse(data || '{}') }); }
        catch { resolve({ statusCode: res.statusCode, body: {} }); }
      });
    });
    req.on('error', reject);
    if (raw) req.write(raw);
    req.end();
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function runCanvasCli(argv) {
  const opts = parseCanvasArgs(argv);
  if (opts.help) {
    return {
      ok: true,
      usage: 'node canvas-cli.mjs <open|render|await|pending|stop> [file] [--out file.html] [--port 4517] [--timeout 120000] [--state-dir dir] [--json] [--dry-run]',
    };
  }

  if (opts.command === 'render') {
    if (!opts.target) throw new Error('render requires a diagram spec file path');
    const resolved = path.resolve(opts.target);
    const raw = readTargetFileSafe(resolved);
    const spec = parseDiagramSpec(raw);
    const defaultOut = `${resolved.replace(/(?:\.diagram)?\.(?:json|md)$/i, '')}.html`;
    const outFile = path.resolve(opts.out || defaultOut);
    if (opts.dryRun) {
      return { ok: true, dryRun: true, command: 'render', kind: spec.kind, nodes: spec.nodes.length, edges: spec.edges.length, outFile: outFile.replace(/\\/g, '/') };
    }
    const output = outFile.toLowerCase().endsWith('.svg') ? compileDiagramSvg(spec) : renderDiagramHtml(spec);
    const bytes = Buffer.byteLength(output, 'utf8');
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, output, 'utf8');
    return { ok: true, command: 'render', kind: spec.kind, nodes: spec.nodes.length, edges: spec.edges.length, outFile: outFile.replace(/\\/g, '/'), bytes };
  }

  const serverJsonPath = path.join(opts.stateDir, 'server.json');
  const stateJsonPath = path.join(opts.stateDir, 'state.json');
  const recorded = fs.existsSync(serverJsonPath) ? JSON.parse(fs.readFileSync(serverJsonPath, 'utf8')) : null;
  const activePort = opts.port || recorded?.port || 4517;

  if (opts.command === 'open' || opts.command === 'serve') {
    if (!opts.target) throw new Error(`${opts.command} requires a target file path`);
    const resolved = path.resolve(opts.target);
    readTargetFileSafe(resolved);
    if (opts.dryRun) {
      return { ok: true, dryRun: true, command: opts.command, targetFile: resolved.replace(/\\/g, '/'), host: '127.0.0.1', port: activePort };
    }
    if (opts.command === 'serve' || opts.foreground) {
      const srv = createCanvasServer({
        targetFile: resolved,
        port: activePort,
        stateFile: stateJsonPath,
        onStop: () => { fs.rmSync(serverJsonPath, { force: true }); process.exit(0); },
      });
      const bound = await srv.listen();
      fs.mkdirSync(opts.stateDir, { recursive: true });
      fs.writeFileSync(serverJsonPath, JSON.stringify({ pid: process.pid, port: bound.port, url: bound.url, targetFile: resolved.replace(/\\/g, '/') }, null, 2));
      return { ok: true, status: 'serving', ...bound, targetFile: resolved.replace(/\\/g, '/') };
    }

    const child = spawn(process.execPath, [__filename, 'serve', resolved, '--port', String(activePort), '--state-dir', opts.stateDir], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    });
    child.unref();
    for (let i = 0; i < 40; i++) {
      await sleep(75);
      try {
        const health = await loopbackRequest(activePort, 'GET', '/api/health');
        if (health.statusCode === 200 && health.body?.ok) {
          return { ok: true, status: 'open', url: `http://127.0.0.1:${activePort}/`, port: activePort, targetFile: health.body.targetFile };
        }
      } catch { /* server starting */ }
    }
    throw new Error(`Canvas server did not become healthy on 127.0.0.1:${activePort}`);
  }

  if (opts.dryRun) return { ok: true, dryRun: true, command: opts.command, host: '127.0.0.1', port: activePort };

  if (opts.command === 'pending') {
    try {
      const state = await loopbackRequest(activePort, 'GET', '/api/state');
      const pending = (state.body.annotations || []).filter((a) => !a.delivered);
      return { ok: true, running: true, status: state.body.status, pendingCount: pending.length, verdict: state.body.verdict, items: pending };
    } catch {
      const saved = fs.existsSync(stateJsonPath) ? JSON.parse(fs.readFileSync(stateJsonPath, 'utf8')) : null;
      const pending = (saved?.annotations || []).filter((a) => !a.delivered);
      return { ok: true, running: false, status: saved?.status || 'idle', pendingCount: pending.length, verdict: saved?.verdict || null, items: pending };
    }
  }

  if (opts.command === 'await') {
    const query = new URLSearchParams({ timeoutMs: String(opts.timeout), ...(opts.ack ? { ack: opts.ack } : {}) });
    const res = await loopbackRequest(activePort, 'GET', `/api/await?${query}`);
    if (res.body?.status === 'feedback' && res.body.claimId) {
      await loopbackRequest(activePort, 'POST', '/api/ack', { claimId: res.body.claimId });
    }
    return res.body;
  }

  try { await loopbackRequest(activePort, 'POST', '/api/stop'); } catch { /* already stopped */ }
  fs.rmSync(serverJsonPath, { force: true });
  return { ok: true, status: 'stopped', port: activePort };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rawArgs = process.argv.slice(2);
  runCanvasCli(rawArgs).then((res) => {
    if (rawArgs.includes('--json') || res.usage === undefined) console.log(JSON.stringify(res, null, 2));
    else console.log(res.usage);
  }).catch((err) => {
    console.error(JSON.stringify({ ok: false, error: err.message }));
    process.exit(1);
  });
}
