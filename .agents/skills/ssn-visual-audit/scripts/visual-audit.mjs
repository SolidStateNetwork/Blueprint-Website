#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SolidStateNetwork

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { findBrowser, withCdpPage } from '../../../lib/ssn-cdp.mjs';
import { BROWSER_LAYOUT_TOKEN_EXPR, BROWSER_SEO_SNAPSHOT_EXPR, evaluateSeoSnapshot } from './dom-wcag-seo.mjs';
import { CARD_RATIOS, renderShowcaseHtml, sanitizeCardId } from './showcase-card.mjs';

const PRESET_VIEWPORTS = Object.freeze({
  desktop: { width: 1440, height: 900 },
  tablet: { width: 768, height: 1024 },
  mobile: { width: 390, height: 844 },
});

const STATIC_MIMES = Object.freeze({
  '.html': 'text/html; charset=utf-8', '.htm': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
});

export function parseAuditArgs(argv) {
  const opts = {
    target: null, card: null, sizes: ['desktop'], dpr: 1, full: false, offline: null, allowNetwork: false,
    seo: false, tokens: false, out: './shots', strict: false, asJson: false, dryRun: false, help: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') opts.help = true;
    else if (a === '--size') opts.sizes = String(argv[++i] || '').split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--dpr') opts.dpr = Number(argv[++i]);
    else if (a === '--full') opts.full = true;
    else if (a === '--offline') opts.offline = true;
    else if (a === '--allow-network') opts.allowNetwork = true;
    else if (a === '--seo') opts.seo = true;
    else if (a === '--tokens') opts.tokens = true;
    else if (a === '--card' || a === '--showcase') opts.card = argv[++i];
    else if (a === '--out') opts.out = argv[++i];
    else if (a === '--strict') opts.strict = true;
    else if (a === '--json') opts.asJson = true;
    else if (a === '--dry-run') opts.dryRun = true;
    else if (!a.startsWith('-') && !opts.target) opts.target = a;
    else throw new Error(`Unknown flag: ${a}`);
  }
  return opts;
}

function resolveOfflineFlag(opts) {
  if (opts.allowNetwork) return false;
  if (opts.offline !== null) return Boolean(opts.offline);
  return Boolean(opts.card) || !/^https?:\/\//i.test(opts.target || '');
}

function resolveViewport(token) {
  if (PRESET_VIEWPORTS[token]) return { name: token, ...PRESET_VIEWPORTS[token] };
  const match = String(token).match(/^(\d{2,5})x(\d{2,5})$/i);
  if (!match) throw new Error(`Invalid viewport size "${token}". Use desktop, tablet, mobile, or WxH.`);
  return { name: token, width: Number(match[1]), height: Number(match[2]) };
}

function startStaticLoopbackServer(rootDir) {
  const realRoot = fs.realpathSync(rootDir);
  const server = http.createServer((req, res) => {
    try {
      const parsed = new URL(req.url || '/', 'http://127.0.0.1');
      const rel = decodeURIComponent(parsed.pathname).replace(/^\/+/, '') || 'index.html';
      if (rel.split('/').some((seg) => seg.startsWith('.'))) { res.writeHead(404).end(); return; }
      if (rel === 'favicon.ico' && !fs.existsSync(path.join(realRoot, 'favicon.ico'))) { res.writeHead(204).end(); return; }
      const candidate = path.resolve(realRoot, rel);
      if (!fs.existsSync(candidate) || fs.lstatSync(candidate).isSymbolicLink()) { res.writeHead(404).end(); return; }
      const realTarget = fs.realpathSync(candidate);
      const relCheck = path.relative(realRoot, realTarget);
      const mime = STATIC_MIMES[path.extname(realTarget).toLowerCase()];
      if (relCheck.startsWith('..') || path.isAbsolute(relCheck) || !mime || !fs.statSync(realTarget).isFile()) {
        res.writeHead(404).end(); return;
      }
      res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
      res.end(fs.readFileSync(realTarget));
    } catch {
      res.writeHead(404).end();
    }
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

export async function runVisualAudit(opts) {
  const viewports = opts.card ? [] : opts.sizes.map(resolveViewport);
  const outDir = path.resolve(opts.out);
  const offline = resolveOfflineFlag(opts);
  const browserPath = findBrowser();

  if (opts.dryRun) {
    if (!opts.card && !opts.target) throw new Error('Specify a target URL/HTML file or --card <spec.json>');
    return {
      ok: true, dryRun: true, mode: opts.card ? 'card' : 'audit', target: opts.card || opts.target,
      outDir: outDir.replace(/\\/g, '/'), viewports, offline, seo: opts.seo, tokens: opts.tokens, browserFound: Boolean(browserPath),
    };
  }

  fs.mkdirSync(outDir, { recursive: true });
  if (opts.card) {
    const specFile = path.resolve(opts.card);
    const raw = JSON.parse(fs.readFileSync(specFile, 'utf8').replace(/^\uFEFF/, ''));
    const specs = Array.isArray(raw) ? raw : [raw];
    const captures = [];
    await withCdpPage(null, async (page) => {
      for (let i = 0; i < specs.length; i++) {
        page.blockedRequests.length = 0;
        const card = specs[i];
        const [width, height] = CARD_RATIOS[card.ratio] || CARD_RATIOS['16:9'];
        await page.setViewport({ width, height, dpr: 2, mobile: false });
        const html = renderShowcaseHtml(card, path.dirname(specFile));
        await page.send('Page.navigate', { url: `data:text/html;charset=utf-8,${encodeURIComponent(html)}` });
        await page.evaluate('document.fonts ? document.fonts.ready : Promise.resolve()', { awaitPromise: true });
        const { data } = await page.send('Page.captureScreenshot', { format: 'png', fromSurface: true });
        const id = sanitizeCardId(card.id, `card-${i + 1}`);
        const outFile = path.join(outDir, `${id}.png`);
        fs.writeFileSync(outFile, Buffer.from(data, 'base64'));
        captures.push({ id, outFile: outFile.replace(/\\/g, '/'), width, height, dpr: 2, blockedRequests: [...page.blockedRequests] });
      }
    }, { browserPath, offline });
    const blocked = captures.reduce((s, c) => s + c.blockedRequests.length, 0);
    const summary = { ok: blocked === 0, mode: 'card', offline, total_issues: blocked, captures };
    fs.writeFileSync(path.join(outDir, 'audit-report.json'), JSON.stringify(summary, null, 2));
    return summary;
  }

  if (!opts.target) throw new Error('Specify a URL or local HTML file path');
  let staticSrv = null, targetUrl = opts.target;
  if (!/^https?:\/\//i.test(targetUrl)) {
    const localFile = path.resolve(targetUrl);
    if (!fs.existsSync(localFile)) throw new Error(`Target HTML file not found: ${opts.target}`);
    staticSrv = await startStaticLoopbackServer(path.dirname(localFile));
    targetUrl = `http://127.0.0.1:${staticSrv.port}/${encodeURIComponent(path.basename(localFile))}`;
  }

  try {
    const captures = [];
    let seoReport = null, extractedTokens = null;
    await withCdpPage(null, async (page) => {
      for (const vp of viewports) {
        page.consoleErrors.length = 0;
        page.blockedRequests.length = 0;
        await page.setViewport({ width: vp.width, height: vp.height, dpr: opts.dpr, mobile: vp.width <= 480 });
        await page.send('Page.navigate', { url: targetUrl });
        await new Promise((r) => setTimeout(r, 150));
        await page.evaluate('document.fonts ? document.fonts.ready : Promise.resolve()', { awaitPromise: true });
        let captureHeight = vp.height;
        if (opts.full) {
          const metrics = await page.send('Page.getLayoutMetrics');
          captureHeight = Math.min(16384, Math.ceil(metrics.contentSize?.height || vp.height));
          await page.setViewport({ width: vp.width, height: captureHeight, dpr: opts.dpr, mobile: vp.width <= 480 });
        }
        const domAudit = await page.evaluate(BROWSER_LAYOUT_TOKEN_EXPR);
        if (opts.tokens && !extractedTokens) extractedTokens = domAudit?.tokens || null;
        if (opts.seo && !seoReport) seoReport = evaluateSeoSnapshot(await page.evaluate(BROWSER_SEO_SNAPSHOT_EXPR));
        const { data } = await page.send('Page.captureScreenshot', { format: 'png', fromSurface: true });
        const outFile = path.join(outDir, `${vp.name}.png`);
        fs.writeFileSync(outFile, Buffer.from(data, 'base64'));
        const netIssues = page.blockedRequests.map((u) => ({ rule: 'external-network-blocked', detail: u }));
        captures.push({
          size: vp.name, outFile: outFile.replace(/\\/g, '/'), width: vp.width, height: captureHeight, dpr: opts.dpr,
          consoleErrors: [...page.consoleErrors], blockedRequests: [...page.blockedRequests], issues: [...(domAudit?.issues || []), ...netIssues],
        });
      }
    }, { browserPath, offline });

    const totalIssues = captures.reduce((sum, c) => sum + c.issues.length + c.consoleErrors.length, 0) + (seoReport ? seoReport.issues.length : 0);
    const report = { ok: totalIssues === 0, mode: 'audit', offline, total_issues: totalIssues, ...(seoReport ? { seo: seoReport } : {}), ...(extractedTokens ? { tokens: extractedTokens } : {}), captures };
    fs.writeFileSync(path.join(outDir, 'audit-report.json'), JSON.stringify(report, null, 2));
    return report;
  } finally {
    staticSrv?.server.closeAllConnections?.();
    staticSrv?.server.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const raw = process.argv.slice(2);
  const opts = parseAuditArgs(raw);
  if (!raw.length || opts.help) {
    console.log('Usage:\n  node visual-audit.mjs <url|file.html> [--size desktop,mobile] [--dpr 2] [--full] [--offline|--allow-network] [--tokens] [--seo] [--out ./shots] [--strict] [--json] [--dry-run]\n  node visual-audit.mjs --card <spec.json> [--out ./shots] [--json] [--dry-run]');
    process.exit(raw.length ? 0 : 2);
  }
  runVisualAudit(opts).then((report) => {
    if (opts.asJson || opts.dryRun) console.log(JSON.stringify(report, null, 2));
    else console.log(`Completed ${report.mode}: ${report.captures?.length || 0} capture(s), issues: ${report.total_issues ?? 0}`);
    if (opts.strict && !report.ok) process.exit(1);
  }).catch((err) => { console.error(err.message); process.exit(1); });
}
