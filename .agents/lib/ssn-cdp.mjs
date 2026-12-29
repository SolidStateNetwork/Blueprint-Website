// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SolidStateNetwork

import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const POSIX_BINS = [
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium',
  '/usr/bin/chromium-browser', '/snap/bin/chromium', '/usr/bin/microsoft-edge', '/usr/bin/microsoft-edge-stable',
];
const MAC_BINS = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
];
const PATH_NAMES = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'chrome', 'msedge'];
const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]', '::1']);

function isFile(candidate) {
  if (!candidate) return false;
  try { return fs.statSync(candidate).isFile(); } catch { return false; }
}

function isAllowedOfflineUrl(rawUrl) {
  if (!rawUrl || /^(?:about|data|blob):/i.test(rawUrl)) return true;
  try {
    const parsed = new URL(rawUrl);
    return ['http:', 'https:', 'ws:', 'wss:'].includes(parsed.protocol) && LOOPBACK_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function findBrowser(env = process.env) {
  const explicit = env?.CHROME_PATH ? String(env.CHROME_PATH).trim() : '';
  if (explicit && isFile(explicit)) return path.resolve(explicit);

  const candidates = [];
  if (process.platform === 'win32') {
    for (const root of [env?.PROGRAMFILES, env?.['PROGRAMFILES(X86)'], env?.LOCALAPPDATA].filter(Boolean)) {
      candidates.push(
        path.join(root, 'Google', 'Chrome', 'Application', 'chrome.exe'),
        path.join(root, 'Chromium', 'Application', 'chrome.exe'),
        path.join(root, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      );
    }
  } else if (process.platform === 'darwin') {
    candidates.push(...MAC_BINS);
  } else {
    candidates.push(...POSIX_BINS);
  }
  for (const c of candidates) if (isFile(c)) return c;

  const locator = process.platform === 'win32' ? 'where.exe' : 'which';
  for (const name of PATH_NAMES) {
    const res = spawnSync(locator, [name], { encoding: 'utf8', windowsHide: true });
    if (res.status === 0 && res.stdout) {
      const hit = res.stdout.split(/\r?\n/).map((s) => s.trim()).find(Boolean);
      if (hit && isFile(hit)) return hit;
    }
  }
  return null;
}

function waitForDevToolsWs(child, timeoutMs) {
  return new Promise((resolve, reject) => {
    let buf = '';
    const timer = setTimeout(() => { done(); reject(new Error(`CDP startup timed out after ${timeoutMs}ms`)); }, timeoutMs);
    const onData = (chunk) => {
      buf += chunk.toString('utf8');
      const m = buf.match(/DevTools listening on (ws:\/\/127\.0\.0\.1:\d+\/[^\s]+)/);
      if (m) { done(); resolve(m[1]); }
    };
    const onExit = (code) => { done(); reject(new Error(`Browser exited before CDP ready (code ${code ?? 'unknown'})`)); };
    function done() { clearTimeout(timer); child.stderr?.off('data', onData); child.off('exit', onExit); }
    child.stderr?.on('data', onData);
    child.once('exit', onExit);
  });
}

function openCdpTransport(wsUrl, timeoutMs) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let seq = 0;
    const pending = new Map(), listeners = new Set();
    const timer = setTimeout(() => { try { ws.close(); } catch { /* closing */ } reject(new Error('CDP WebSocket connect timeout')); }, timeoutMs);

    ws.addEventListener('open', () => {
      clearTimeout(timer);
      resolve({
        on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
        send(method, params = {}, sessionId = undefined) {
          const id = ++seq;
          return new Promise((res, rej) => {
            const callTimer = setTimeout(() => { pending.delete(id); rej(new Error(`CDP call timed out: ${method}`)); }, timeoutMs);
            pending.set(id, { res, rej, callTimer });
            ws.send(JSON.stringify(sessionId ? { id, method, params, sessionId } : { id, method, params }));
          });
        },
        close() {
          for (const [, p] of pending) { clearTimeout(p.callTimer); p.rej(new Error('CDP transport closed')); }
          pending.clear();
          if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) ws.close();
        },
      });
    });
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(typeof ev.data === 'string' ? ev.data : Buffer.from(ev.data).toString('utf8'));
      if (msg.id && pending.has(msg.id)) {
        const entry = pending.get(msg.id);
        pending.delete(msg.id);
        clearTimeout(entry.callTimer);
        if (msg.error) entry.rej(new Error(msg.error.message || `CDP error (${msg.id})`));
        else entry.res(msg.result || {});
      } else if (msg.method) {
        for (const fn of listeners) fn(msg);
      }
    });
    ws.addEventListener('error', () => { clearTimeout(timer); reject(new Error('CDP WebSocket error')); });
  });
}

export async function withCdpPage(url, fn, { browserPath, viewport, timeoutMs = 15000, offline = false } = {}) {
  const binary = browserPath || findBrowser();
  if (!binary) throw new Error('No Chrome, Chromium, or Edge binary found. Set CHROME_PATH.');
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ssn-cdp-'));
  const child = spawn(binary, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--disable-background-networking', '--disable-extensions', '--mute-audio', '--no-sandbox',
    '--remote-debugging-port=0', `--user-data-dir=${profileDir}`, 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });

  let cdp = null;
  try {
    const wsUrl = await waitForDevToolsWs(child, timeoutMs);
    cdp = await openCdpTransport(wsUrl, timeoutMs);
    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    const send = (method, params = {}) => cdp.send(method, params, sessionId);
    const consoleErrors = [], blockedRequests = [];
    const recordBlocked = (u) => { if (u && !blockedRequests.includes(u)) blockedRequests.push(u); };
    const off = cdp.on((msg) => {
      if (msg.sessionId !== sessionId) return;
      if (msg.method === 'Runtime.exceptionThrown') consoleErrors.push(msg.params?.exceptionDetails?.text || 'Uncaught exception');
      else if (msg.method === 'Log.entryAdded' && msg.params?.entry?.level === 'error') {
        const e = msg.params.entry;
        if (!(/\/favicon\.ico$/i.test(e.url || '') && /404/.test(e.text || ''))) consoleErrors.push(e.text || 'Console error');
      } else if (offline && msg.method === 'Network.webSocketCreated' && !isAllowedOfflineUrl(msg.params?.url)) {
        recordBlocked(msg.params.url);
      } else if (offline && msg.method === 'Network.requestWillBeSent' && !isAllowedOfflineUrl(msg.params?.request?.url)) {
        recordBlocked(msg.params.request.url);
      } else if (offline && msg.method === 'Fetch.requestPaused') {
        const reqUrl = msg.params?.request?.url || '';
        if (isAllowedOfflineUrl(reqUrl)) send('Fetch.continueRequest', { requestId: msg.params.requestId }).catch(() => {});
        else { recordBlocked(reqUrl); send('Fetch.failRequest', { requestId: msg.params.requestId, errorReason: 'BlockedByClient' }).catch(() => {}); }
      }
    });
    const setViewport = ({ width = 1440, height = 900, dpr = 1, mobile = width <= 480 } = {}) =>
      send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile });
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Log.enable');
    if (offline) {
      await send('Network.enable');
      await send('Network.setBlockedURLs', { urls: ['https://*', 'wss://*', 'ws://*'] });
      await send('Fetch.enable', { patterns: [{ urlPattern: 'http://*' }, { urlPattern: 'https://*' }] });
    }
    if (viewport) await setViewport(viewport);
    if (url) {
      const loaded = new Promise((res) => {
        const unsub = cdp.on((m) => { if (m.sessionId === sessionId && m.method === 'Page.loadEventFired') { unsub(); res(); } });
        setTimeout(() => { unsub(); res(); }, Math.min(timeoutMs, 10000)).unref?.();
      });
      await send('Page.navigate', { url });
      await loaded;
      await send('Runtime.evaluate', { expression: 'document.fonts ? document.fonts.ready : Promise.resolve()', awaitPromise: true });
    }
    try {
      const evaluate = async (expression, opts = {}) => (await send('Runtime.evaluate', { expression, returnByValue: true, ...opts })).result?.value;
      return await fn({ send, sessionId, targetId, consoleErrors, blockedRequests, setViewport, evaluate });
    } finally {
      off();
      try { await cdp.send('Target.closeTarget', { targetId }); } catch { /* target closed */ }
    }
  } finally {
    cdp?.close();
    try { child.kill('SIGTERM'); } catch { /* exited */ }
    await new Promise((r) => { child.once('exit', r); setTimeout(r, 350).unref?.(); });
    try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch { /* temp dir cleanup */ }
  }
}
