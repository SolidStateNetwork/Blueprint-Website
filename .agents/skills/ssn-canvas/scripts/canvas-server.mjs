import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { buildCanvasPage } from './canvas-ui.mjs';

export const OFFLINE_CSP = "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'";
const ALLOWED_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]', '::1']);
const MAX_TARGET_BYTES = 8 * 1024 * 1024;
const MAX_JSON_BYTES = 256 * 1024;

function parseHostHeader(rawHost) {
  if (!rawHost || typeof rawHost !== 'string') return null;
  const m = rawHost.trim().match(/^(\[[^\]]+\]|[^:]+)(?::(\d+))?$/);
  if (!m) return null;
  const port = m[2] !== undefined ? Number(m[2]) : null;
  if (port !== null && (!Number.isInteger(port) || port < 1 || port > 65535)) return null;
  return { hostname: m[1].toLowerCase(), port };
}

export function validateLoopbackRequest(req, expectedPort = null) {
  const host = parseHostHeader(req?.headers?.host);
  if (!host || !ALLOWED_HOSTS.has(host.hostname)) return { ok: false, status: 421, reason: 'Blocked non-loopback Host header' };
  if (expectedPort && host.port !== null && host.port !== expectedPort) return { ok: false, status: 421, reason: 'Mismatched loopback Host port' };
  if (req?.headers?.origin !== undefined) {
    try {
      const originHost = new URL(String(req.headers.origin)).hostname.toLowerCase();
      if (!ALLOWED_HOSTS.has(originHost)) return { ok: false, status: 403, reason: 'Blocked non-loopback Origin header' };
    } catch {
      return { ok: false, status: 403, reason: 'Malformed Origin header' };
    }
  }
  return { ok: true };
}

export function readTargetFileSafe(targetPath) {
  const resolved = path.resolve(targetPath);
  const linkStat = fs.lstatSync(resolved);
  if (linkStat.isSymbolicLink() || !linkStat.isFile()) throw new Error(`Refusing symlink or non-regular target file: ${resolved}`);
  const fd = fs.openSync(resolved, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0));
  try {
    const stat = fs.fstatSync(fd);
    if (!stat.isFile() || stat.size > MAX_TARGET_BYTES) throw new Error(`Target file invalid or exceeds ${MAX_TARGET_BYTES} bytes`);
    const buf = Buffer.alloc(stat.size);
    let offset = 0;
    while (offset < stat.size) {
      const n = fs.readSync(fd, buf, offset, stat.size - offset, offset);
      if (n <= 0) break;
      offset += n;
    }
    return buf.subarray(0, offset).toString('utf8');
  } finally {
    fs.closeSync(fd);
  }
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (c) => {
      total += c.length;
      if (total > MAX_JSON_BYTES) { req.destroy(); reject(new Error('Request payload too large')); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) { resolve({}); return; }
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch { reject(new Error('Invalid JSON payload')); }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(JSON.stringify(payload));
}

export function createCanvasServer({ targetFile, port = 0, stateFile = null, claimTtlMs = 30000, onStop = null } = {}) {
  if (!targetFile) throw new Error('createCanvasServer requires targetFile');
  const resolvedTarget = path.resolve(targetFile);
  readTargetFileSafe(resolvedTarget);

  const state = { targetFile: resolvedTarget.replace(/\\/g, '/'), status: 'open', revision: 1, annotations: [], verdict: null, claims: new Map() };
  const sseClients = new Set(), waiters = new Set();
  let watcher = null, boundPort = null;

  const persistState = () => {
    if (!stateFile) return;
    fs.mkdirSync(path.dirname(stateFile), { recursive: true });
    const tmp = `${stateFile}.tmp`;
    const snap = { targetFile: state.targetFile, status: state.status, revision: state.revision, annotations: state.annotations, verdict: state.verdict };
    fs.writeFileSync(tmp, JSON.stringify(snap, null, 2), 'utf8');
    fs.renameSync(tmp, stateFile);
  };

  const unclaimedPayload = () => {
    const now = Date.now();
    for (const [id, c] of state.claims) if (c.expiresAt <= now) state.claims.delete(id);
    const claimed = new Set([...state.claims.values()].flatMap((c) => c.itemIds));
    const items = state.annotations.filter((a) => !a.delivered && !claimed.has(a.id));
    const verdict = state.verdict && !state.verdict.delivered && !claimed.has(state.verdict.id) ? state.verdict : null;
    if (!items.length && !verdict) return null;
    const claimId = crypto.randomBytes(12).toString('hex');
    state.claims.set(claimId, { itemIds: [...items.map((i) => i.id), ...(verdict ? [verdict.id] : [])], expiresAt: now + claimTtlMs });
    return { ok: true, status: 'feedback', claimId, sessionStatus: state.status, verdict, items };
  };

  const ackClaim = (claimId) => {
    const claim = state.claims.get(claimId);
    if (!claim) return false;
    const ids = new Set(claim.itemIds);
    for (const item of state.annotations) if (ids.has(item.id)) item.delivered = true;
    if (state.verdict && ids.has(state.verdict.id)) state.verdict.delivered = true;
    state.claims.delete(claimId);
    persistState();
    return true;
  };

  const wakeWaiters = () => {
    for (const waiter of [...waiters]) {
      const payload = unclaimedPayload();
      if (!payload) break;
      waiters.delete(waiter);
      waiter(payload);
    }
  };

  const server = http.createServer(async (req, res) => {
    const check = validateLoopbackRequest(req, boundPort);
    if (!check.ok) { sendJson(res, check.status, { ok: false, error: check.reason }); return; }
    const url = new URL(req.url || '/', `http://127.0.0.1:${boundPort || 80}`);

    try {
      if (req.method === 'GET' && url.pathname === '/') {
        const content = readTargetFileSafe(resolvedTarget);
        const mode = /\.html?$/i.test(resolvedTarget) ? 'html' : 'markdown';
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': OFFLINE_CSP, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
        res.end(buildCanvasPage({ title: path.basename(resolvedTarget), filePath: state.targetFile, mode, content }));
      } else if (req.method === 'GET' && url.pathname === '/api/health') {
        sendJson(res, 200, { ok: true, app: 'ssn-canvas', targetFile: state.targetFile, port: boundPort, status: state.status, pendingCount: state.annotations.filter((a) => !a.delivered).length });
      } else if (req.method === 'GET' && url.pathname === '/api/state') {
        sendJson(res, 200, { ok: true, targetFile: state.targetFile, status: state.status, revision: state.revision, annotations: state.annotations, verdict: state.verdict });
      } else if (req.method === 'GET' && url.pathname === '/api/events') {
        res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
        res.write(`event: ready\ndata: {"revision":${state.revision}}\n\n`);
        sseClients.add(res);
        req.on('close', () => sseClients.delete(res));
      } else if (req.method === 'POST' && url.pathname === '/api/annotations') {
        const body = await readJsonBody(req);
        const comment = String(body.comment || '').trim().slice(0, 2000);
        if (!comment) { sendJson(res, 400, { ok: false, error: 'comment is required' }); return; }
        const note = {
          id: `note-${state.annotations.length + 1}`,
          kind: ['element', 'text', 'comment'].includes(body.kind) ? body.kind : 'comment',
          selector: String(body.selector || '').slice(0, 300),
          quote: String(body.quote || '').slice(0, 600),
          comment,
          delivered: false,
          createdAt: new Date().toISOString(),
        };
        state.annotations.push(note);
        persistState(); wakeWaiters();
        sendJson(res, 201, { ok: true, annotation: note });
      } else if (req.method === 'POST' && url.pathname === '/api/verdict') {
        const body = await readJsonBody(req);
        if (!['approved', 'changes_requested'].includes(body.decision)) { sendJson(res, 400, { ok: false, error: 'decision must be approved or changes_requested' }); return; }
        state.status = body.decision;
        state.verdict = { id: `verdict-${Date.now()}`, decision: body.decision, summary: String(body.summary || '').slice(0, 2000), delivered: false, createdAt: new Date().toISOString() };
        persistState(); wakeWaiters();
        sendJson(res, 200, { ok: true, verdict: state.verdict });
      } else if (req.method === 'POST' && url.pathname === '/api/ack') {
        const body = await readJsonBody(req);
        sendJson(res, 200, { ok: true, acknowledged: ackClaim(String(body.claimId || '')) });
      } else if (req.method === 'GET' && url.pathname === '/api/await') {
        const ackId = url.searchParams.get('ack');
        if (ackId) ackClaim(ackId);
        const immediate = unclaimedPayload();
        if (immediate) { sendJson(res, 200, immediate); return; }
        const timeoutMs = Math.max(20, Math.min(300000, Number(url.searchParams.get('timeoutMs') || 30000)));
        const finish = (payload) => { clearTimeout(timer); waiters.delete(finish); sendJson(res, 200, payload); };
        const timer = setTimeout(() => finish({ ok: true, status: 'waiting', sessionStatus: state.status, verdict: null, items: [] }), timeoutMs);
        waiters.add(finish);
        req.on('close', () => { clearTimeout(timer); waiters.delete(finish); });
      } else if (req.method === 'POST' && url.pathname === '/api/stop') {
        sendJson(res, 200, { ok: true, status: 'stopping' });
        setImmediate(() => { close().then(() => onStop?.()); });
      } else {
        sendJson(res, 404, { ok: false, error: 'Not found' });
      }
    } catch (err) {
      sendJson(res, 500, { ok: false, error: err.message });
    }
  });

  async function listen(listenPort = port) {
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(listenPort, '127.0.0.1', resolve); });
    boundPort = server.address().port;
    persistState();
    let debounce = null;
    try {
      watcher = fs.watch(path.dirname(resolvedTarget), (_, changed) => {
        if (changed && changed !== path.basename(resolvedTarget)) return;
        clearTimeout(debounce);
        debounce = setTimeout(() => {
          state.revision += 1;
          for (const client of sseClients) client.write(`event: reload\ndata: {"revision":${state.revision}}\n\n`);
        }, 80);
      });
    } catch { /* directory watch optional on virtual filesystems */ }
    return { host: '127.0.0.1', port: boundPort, url: `http://127.0.0.1:${boundPort}/` };
  }

  async function close() {
    watcher?.close(); watcher = null;
    for (const client of sseClients) client.end();
    sseClients.clear();
    for (const waiter of waiters) waiter({ ok: true, status: 'stopped', sessionStatus: 'closed', verdict: null, items: [] });
    waiters.clear();
    if (server.listening) { server.closeAllConnections?.(); await new Promise((r) => server.close(r)); }
  }

  return { server, listen, close, getState: () => ({ ...state, claimsCount: state.claims.size }), getPort: () => boundPort };
}
