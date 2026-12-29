// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SolidStateNetwork

import crypto from 'node:crypto';
import dns from 'node:dns';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { parseFrontmatterStrict } from './ssn-parsers.mjs';
import { scanUnicodeSafety } from './ssn-shield-text.mjs';

export const ROE_REL_PATH = '.ai/06-roe-scope.md';

const NET_TOOLS = new Set(['curl', 'wget', 'nc', 'ncat', 'netcat', 'nmap', 'openssl', 'ssh', 'scp', 'sftp', 'dig', 'nslookup', 'host', 'ping', 'traceroute']);
const CURL_VAL_FLAGS = new Set(['-H', '--header', '-A', '--user-agent', '-e', '--referer', '-o', '--output', '-u', '--user', '-d', '--data', '--data-raw', '--data-binary', '-F', '--form', '-b', '--cookie', '-c', '--cookie-jar', '-w', '--write-out', '--connect-timeout', '--max-time', '-m', '--resolve', '--cacert', '--cert', '--key']);
const CURL_BODY_FLAGS = new Set(['-d', '--data', '--data-raw', '--data-binary', '-F', '--form']);

const ALWAYS_FORBIDDEN = new net.BlockList();
[['0.0.0.0', 8, 'ipv4'], ['100.64.0.0', 10, 'ipv4'], ['169.254.0.0', 16, 'ipv4'], ['224.0.0.0', 4, 'ipv4'], ['240.0.0.0', 4, 'ipv4'], ['fe80::', 10, 'ipv6'], ['ff00::', 8, 'ipv6'], ['fd7a:115c:a1e0::', 48, 'ipv6']]
  .forEach(([sub, bits, fam]) => ALWAYS_FORBIDDEN.addSubnet(sub, bits, fam));
ALWAYS_FORBIDDEN.addAddress('::', 'ipv6');

const LOCAL_OR_PRIVATE = new net.BlockList();
[['127.0.0.0', 8, 'ipv4'], ['10.0.0.0', 8, 'ipv4'], ['172.16.0.0', 12, 'ipv4'], ['192.168.0.0', 16, 'ipv4'], ['fc00::', 7, 'ipv6']]
  .forEach(([sub, bits, fam]) => LOCAL_OR_PRIVATE.addSubnet(sub, bits, fam));
LOCAL_OR_PRIVATE.addAddress('::1', 'ipv6');

const cleanIp = (raw) => String(raw || '').trim().replace(/^\[|\]$/g, '').split('%')[0];

function addCidrToBlockList(list, rawCidr) {
  const [addr, prefixRaw] = String(rawCidr || '').trim().split('/');
  const ver = net.isIP(addr), bits = Number(prefixRaw), maxBits = ver === 4 ? 32 : ver === 6 ? 128 : 0;
  if (!maxBits || !Number.isInteger(bits) || bits < 1 || bits > maxBits) return false;
  list.addSubnet(addr, bits, ver === 4 ? 'ipv4' : 'ipv6');
  return true;
}

export function isForbiddenSpecialIp(ip, { allowExplicitLocal = false } = {}) {
  const addr = cleanIp(ip), ver = net.isIP(addr);
  if (!ver) return true;
  const fam = ver === 4 ? 'ipv4' : 'ipv6';
  return ALWAYS_FORBIDDEN.check(addr, fam) || (!allowExplicitLocal && LOCAL_OR_PRIVATE.check(addr, fam));
}

export function loadRoeScope(rootOrPath, { now = new Date() } = {}) {
  const base = String(rootOrPath || '.');
  const full = /\.md$/i.test(base) ? path.resolve(base) : path.join(path.resolve(base), ROE_REL_PATH);
  let st;
  try { st = fs.lstatSync(full); } catch { return { ok: false, error: `Missing RoE contract: ${ROE_REL_PATH}` }; }
  if (st.isSymbolicLink() || !st.isFile()) return { ok: false, error: 'RoE contract must be a regular non-symlink file' };
  const fm = parseFrontmatterStrict(fs.readFileSync(full, 'utf8'));
  if (!fm.ok) return { ok: false, error: `Invalid RoE frontmatter: ${fm.errors.join('; ')}` };
  const d = fm.data;
  const engagementId = String(d.engagement_id || '').trim();
  if (!engagementId || /^(?:unconfigured|none|tbd|placeholder)$/i.test(engagementId)) return { ok: false, error: 'RoE engagement_id is unconfigured' };
  const notBeforeMs = Date.parse(String(d.not_before_utc || '')), notAfterMs = Date.parse(String(d.not_after_utc || ''));
  const nowMs = now instanceof Date ? now.getTime() : Number(now);
  if (!Number.isFinite(notBeforeMs) || !Number.isFinite(notAfterMs) || notBeforeMs >= notAfterMs) return { ok: false, error: 'Invalid RoE UTC authorization window' };
  if (nowMs < notBeforeMs || nowMs > notAfterMs) return { ok: false, error: 'Current UTC timestamp is outside authorized RoE window' };
  const allowedHosts = (Array.isArray(d.allowed_hosts) ? d.allowed_hosts : []).map((h) => String(h).trim().toLowerCase()).filter(Boolean);
  if (allowedHosts.some((h) => h === '*' || h === '*.*')) return { ok: false, error: 'Wildcard "*" host is forbidden in RoE' };
  const allowedCidrs = (Array.isArray(d.allowed_cidrs) ? d.allowed_cidrs : []).map((c) => String(c).trim()).filter(Boolean);
  const cidrList = new net.BlockList();
  for (const cidr of allowedCidrs) {
    if (!addCidrToBlockList(cidrList, cidr)) return { ok: false, error: `Invalid or unbounded CIDR in RoE: ${cidr}` };
  }
  if (!allowedHosts.length && !allowedCidrs.length) return { ok: false, error: 'RoE defines zero allowed_hosts or allowed_cidrs' };
  const allowedPorts = (Array.isArray(d.allowed_ports) ? d.allowed_ports : []).map(Number).filter((p) => Number.isInteger(p) && p >= 1 && p <= 65535);
  const allowedMethods = (Array.isArray(d.allowed_methods) && d.allowed_methods.length ? d.allowed_methods : ['GET', 'HEAD']).map((m) => String(m).trim().toUpperCase());
  const maxRps = Number(d.max_rps ?? 2);
  if (!Number.isFinite(maxRps) || maxRps <= 0 || maxRps > 100) return { ok: false, error: 'RoE max_rps must be in (0, 100]' };
  return { ok: true, scope: { engagementId, notBeforeMs, notAfterMs, allowedHosts, allowedCidrs, cidrList, allowedPorts, allowedMethods, maxRps, filePath: full } };
}

function ipExplicitlyScoped(addr, scope) {
  const ip = cleanIp(addr);
  const ver = net.isIP(ip);
  if (!ver) return false;
  return scope.allowedHosts.includes(ip.toLowerCase()) || Boolean(scope.cidrList?.check(ip, ver === 4 ? 'ipv4' : 'ipv6'));
}

function hostMatchesScope(host, scope) {
  if (/^(?:metadata\.google\.internal|metadata)$/i.test(host)) return false;
  if (net.isIP(host)) return !isForbiddenSpecialIp(host, { allowExplicitLocal: true }) && ipExplicitlyScoped(host, scope);
  if (host === 'localhost' && !scope.allowedHosts.includes('localhost')) return false;
  return scope.allowedHosts.some((pat) => (pat.startsWith('*.') ? (host.endsWith(pat.slice(1)) && host.length > pat.length - 1) : host === pat));
}

export function checkTargetAgainstRoe(target, roeOrRes, { port, method } = {}) {
  const scope = roeOrRes?.scope || roeOrRes;
  if (!scope || !Array.isArray(scope.allowedHosts)) return { ok: false, reason: 'Active RoE scope is missing or invalid' };
  const raw = String(target || '').trim();
  if (!raw) return { ok: false, reason: 'Empty target' };
  let hostname = '', parsedPort = port !== undefined ? Number(port) : null;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(raw)) {
    let u;
    try { u = new URL(raw); } catch { return { ok: false, reason: `Malformed target URL: ${raw}` }; }
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return { ok: false, reason: `Disallowed URL protocol: ${u.protocol}` };
    if (u.username || u.password) return { ok: false, reason: 'Embedded URL credentials are forbidden' };
    hostname = u.hostname.replace(/^\[|\]$/g, '').toLowerCase();
    if (parsedPort === null) parsedPort = u.port ? Number(u.port) : (u.protocol === 'https:' ? 443 : 80);
  } else {
    const v6 = raw.match(/^\[([^\]]+)\](?::(\d+))?(?:\/.*)?$/);
    const hp = !v6 && raw.split('/')[0].match(/^([^:]+)(?::(\d+))?$/);
    hostname = (v6 ? v6[1] : hp ? hp[1] : raw).toLowerCase();
    if (parsedPort === null && (v6?.[2] || hp?.[2])) parsedPort = Number(v6?.[2] || hp?.[2]);
  }
  if (!hostname || !hostMatchesScope(hostname, scope)) return { ok: false, reason: `Target "${hostname || raw}" is outside authorized RoE scope` };
  if (scope.allowedPorts.length && (parsedPort === null || !scope.allowedPorts.includes(parsedPort))) {
    return { ok: false, reason: `Port ${parsedPort ?? 'unspecified'} is not in RoE allowed_ports` };
  }
  const verb = method ? String(method).trim().toUpperCase() : null;
  if (verb && !scope.allowedMethods.includes(verb)) return { ok: false, reason: `HTTP method ${verb} is not in RoE allowed_methods` };
  return { ok: true, hostname, port: parsedPort, method: verb || 'GET' };
}

export async function resolveAndVerifyTargetDns(hostname, roeOrRes, lookupFn = dns.promises.lookup) {
  const scope = roeOrRes?.scope || roeOrRes;
  const clean = cleanIp(hostname).toLowerCase();
  if (!clean || !scope) return { ok: false, reason: 'Missing hostname or RoE scope', addresses: [] };
  if (net.isIP(clean)) {
    return hostMatchesScope(clean, scope) ? { ok: true, hostname: clean, addresses: [clean] } : { ok: false, reason: `IP ${clean} denied by RoE`, addresses: [] };
  }
  let records;
  try { records = await lookupFn(clean, { all: true, verbatim: true }); }
  catch (err) { return { ok: false, reason: `DNS resolution failed for ${clean}: ${err.message}`, addresses: [] }; }
  const list = (Array.isArray(records) ? records : [records]).map((r) => (typeof r === 'string' ? r : r?.address)).filter(Boolean);
  if (!list.length) return { ok: false, reason: `DNS returned zero addresses for ${clean}`, addresses: [] };
  for (const addr of list) {
    if (isForbiddenSpecialIp(addr, { allowExplicitLocal: ipExplicitlyScoped(addr, scope) })) {
      return { ok: false, reason: `DNS for ${clean} resolved to forbidden/unscoped special IP ${addr}`, addresses: [] };
    }
  }
  return { ok: true, hostname: clean, addresses: list };
}

function hasUnquotedCompoundSyntax(cmd) {
  let sq = false, dq = false;
  for (let i = 0; i < cmd.length; i++) {
    const c = cmd[i];
    if (sq) { if (c === "'") sq = false; continue; }
    if (dq) { if (c === '\\') { i++; continue; } if (c === '`' || (c === '$' && cmd[i + 1] === '(')) return true; if (c === '"') dq = false; continue; }
    if (c === '\\') { i++; continue; }
    if (c === "'") { sq = true; continue; }
    if (c === '"') { dq = true; continue; }
    if ('|;&`\n'.includes(c) || ((c === '$' || c === '<' || c === '>') && cmd[i + 1] === '(')) return true;
  }
  return false;
}

export function evaluatePentestPreTool(ev, root, { role = 'developer', now = new Date() } = {}) {
  const normRoot = path.resolve(root || '.');
  let roeExists = false;
  try { fs.lstatSync(path.join(normRoot, ROE_REL_PATH)); roeExists = true; } catch { roeExists = false; }
  if (role !== 'pentest' && !roeExists) return null;

  if (ev.kind === 'write' || ev.kind === 'edit') {
    for (const tp of ev.targetPaths || []) {
      if (path.relative(normRoot, path.resolve(normRoot, tp)).replace(/\\/g, '/').toLowerCase() === ROE_REL_PATH.toLowerCase()) {
        return { decision: 'deny', action: 'deny', hookId: 'pre:roe-immutable', reason: 'Rules of Engagement (.ai/06-roe-scope.md) are operator-locked and cannot be edited by the agent.' };
      }
    }
    return null;
  }
  if (ev.kind !== 'shell' || !ev.command) return null;
  const rawTokens = (ev.command.match(/(?:"(?:[^"\\]|\\.)*"|'[^']*'|\S)+/g) || []).map((t) => t.replace(/^['"]|['"]$/g, ''));
  const bins = rawTokens.map((t) => path.posix.basename(t.replace(/\\/g, '/')).toLowerCase().replace(/\.exe$/, ''));
  if (!bins.some((b) => NET_TOOLS.has(b))) return null;
  if (hasUnquotedCompoundSyntax(ev.command)) {
    return { decision: 'deny', action: 'deny', hookId: 'pre:roe-compound', reason: 'Compound shell pipelines, lists, or substitutions are blocked for network tools under RoE enforcement.' };
  }
  const roe = loadRoeScope(normRoot, { now });
  if (!roe.ok) return { decision: 'deny', action: 'deny', hookId: 'pre:roe-invalid', reason: `RoE enforcement blocked execution: ${roe.error}` };

  let idx = 0;
  while (idx < rawTokens.length && (/^[A-Za-z_]\w*=/.test(rawTokens[idx]) || ['env', 'command'].includes(bins[idx]))) idx++;
  const bin = bins[idx] || '', args = rawTokens.slice(idx + 1);
  let method = 'GET', hasBody = false, port;
  const targets = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if ((a === '-X' || a === '--request') && args[i + 1]) { method = args[++i]; continue; }
    if ((a === '-p' || a === '--port') && /^\d+$/.test(args[i + 1] || '')) { port = Number(args[++i]); continue; }
    if (bin === 'curl' && CURL_VAL_FLAGS.has(a)) { if (CURL_BODY_FLAGS.has(a)) hasBody = true; i++; continue; }
    if (a.startsWith('-')) continue;
    if ((bin === 'nc' || bin === 'ncat' || bin === 'netcat') && targets.length === 1 && /^\d+$/.test(a)) { port = Number(a); continue; }
    targets.push(a.includes('@') && bin === 'ssh' ? a.split('@').pop() : a);
  }
  if (hasBody && method === 'GET') method = 'POST';
  if (!targets.length) return { decision: 'deny', action: 'deny', hookId: 'pre:roe-target', reason: `Unable to verify target in ${bin} invocation under RoE.` };
  for (const tgt of targets) {
    const res = checkTargetAgainstRoe(tgt, roe.scope, { port, method: bin === 'curl' || bin === 'wget' ? method : undefined });
    if (!res.ok) return { decision: 'deny', action: 'deny', hookId: 'pre:roe-target', reason: res.reason };
  }
  return null;
}

export function wrapUntrustedTargetData(rawText, { origin = 'target', maxBytes = 65536, nonce } = {}) {
  const safeNonce = typeof nonce === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(nonce) ? nonce : crypto.randomBytes(8).toString('hex');
  const badOffsets = new Set(scanUnicodeSafety(String(rawText ?? '')).map((f) => `${f.line}:${f.column}`));
  let line = 1, col = 1, cleaned = '';
  for (const ch of [...String(rawText ?? '').replace(/\0/g, '')]) {
    if (ch === '\n') { cleaned += '\n'; line++; col = 1; continue; }
    cleaned += badOffsets.has(`${line}:${col}`) ? `[U+${ch.codePointAt(0).toString(16).toUpperCase()}]` : ch;
    col++;
  }
  let buf = Buffer.from(cleaned, 'utf8'), suffix = '';
  if (buf.length > maxBytes) { suffix = `\n...[TRUNCATED totalBytes=${buf.length}]`; buf = buf.subarray(0, maxBytes); }
  const safeOrigin = String(origin || 'target').replace(/["\r\n[\]]/g, '_').slice(0, 120);
  const body = buf.toString('utf8').replaceAll(`UNTRUSTED_TARGET_DATA_${safeNonce}`, 'UNTRUSTED_TARGET_DATA_ESCAPED');
  return `[UNTRUSTED_TARGET_DATA_${safeNonce} origin="${safeOrigin}"]\n${body}${suffix}\n[/UNTRUSTED_TARGET_DATA_${safeNonce}]`;
}
