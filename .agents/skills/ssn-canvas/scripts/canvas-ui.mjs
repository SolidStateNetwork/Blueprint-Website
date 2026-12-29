// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SolidStateNetwork

import { compileDiagramSvg, parseDiagramSpec } from './diagram-svg.mjs';

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
  ));
}

function formatInline(raw) {
  return escapeHtml(raw)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => {
      const clean = href.trim();
      return /^(?:https?:|mailto:|#|\.?\/)/i.test(clean) ? `<a href="${clean}">${label}</a>` : label;
    });
}

export function renderMarkdownDocument(markdown) {
  const lines = String(markdown ?? '').replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let inFence = false, fenceLang = '', fenceBuf = [], listItems = [], tableRows = [];

  const flushList = () => {
    if (!listItems.length) return;
    blocks.push(`<ul>${listItems.map((item) => `<li>${formatInline(item)}</li>`).join('')}</ul>`);
    listItems = [];
  };
  const flushTable = () => {
    if (!tableRows.length) return;
    const [head, ...body] = tableRows;
    const th = head.map((c) => `<th>${formatInline(c)}</th>`).join('');
    const rows = body.filter((r) => !r.every((c) => /^:?-{2,}:?$/.test(c)))
      .map((r) => `<tr>${r.map((c) => `<td>${formatInline(c)}</td>`).join('')}</tr>`).join('');
    blocks.push(`<table><thead><tr>${th}</tr></thead><tbody>${rows}</tbody></table>`);
    tableRows = [];
  };

  for (const line of lines) {
    const fence = line.match(/^\s*```([\w-]*)\s*$/);
    if (fence) {
      flushList(); flushTable();
      if (!inFence) { inFence = true; fenceLang = fence[1] || 'text'; fenceBuf = []; }
      else { blocks.push(`<pre data-lang="${escapeHtml(fenceLang)}"><code>${escapeHtml(fenceBuf.join('\n'))}</code></pre>`); inFence = false; }
      continue;
    }
    if (inFence) { fenceBuf.push(line); continue; }
    const trimmed = line.trim();
    if (trimmed.startsWith('|') && trimmed.endsWith('|') && trimmed.length > 2) {
      flushList();
      tableRows.push(trimmed.slice(1, -1).split('|').map((c) => c.trim()));
      continue;
    }
    flushTable();
    const listMatch = line.match(/^\s*(?:[-*+]|\d+\.)\s+(.+)$/);
    if (listMatch) { listItems.push(listMatch[1]); continue; }
    flushList();
    if (!trimmed) continue;
    if (/^-{3,}$/.test(trimmed)) { blocks.push('<hr>'); continue; }
    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      const lv = heading[1].length;
      const id = heading[2].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `sec-${blocks.length}`;
      blocks.push(`<h${lv} id="${escapeHtml(id)}">${formatInline(heading[2])}</h${lv}>`);
    } else if (trimmed.startsWith('> ')) {
      blocks.push(`<blockquote>${formatInline(trimmed.slice(2))}</blockquote>`);
    } else {
      blocks.push(`<p>${formatInline(trimmed)}</p>`);
    }
  }
  flushList(); flushTable();
  if (inFence) blocks.push(`<pre><code>${escapeHtml(fenceBuf.join('\n'))}</code></pre>`);
  return `<article class="ssn-md-doc">${blocks.join('\n')}</article>`;
}

const STAGE_CSS = `*{box-sizing:border-box}
body{margin:0;background:#0b101a;color:#e5e9f0;font:15px/1.6 system-ui,-apple-system,'Segoe UI',sans-serif;padding:56px 24px 48px}
#ssn-stage{max-width:1080px;margin:0 auto;background:#111827;border:1px solid #1f2937;border-radius:10px;padding:28px 32px}
.ssn-md-doc h1,.ssn-md-doc h2,.ssn-md-doc h3{color:#f8fafc;line-height:1.25;margin:1.2em 0 .5em}
.ssn-md-doc h1{font-size:1.75rem;margin-top:0;border-bottom:1px solid #1f2937;padding-bottom:.4em}
.ssn-md-doc code{font-family:ui-monospace,'Cascadia Code',monospace;font-size:.88em;background:#1e293b;padding:2px 6px;border-radius:4px}
.ssn-md-doc pre{background:#090d16;border:1px solid #1f2937;border-radius:8px;padding:14px;overflow-x:auto}
.ssn-md-doc pre code{background:none;padding:0}
.ssn-md-doc table{width:100%;border-collapse:collapse;margin:14px 0;font-size:.92rem}
.ssn-md-doc th,.ssn-md-doc td{border:1px solid #1f2937;padding:8px 10px;text-align:left}
.ssn-md-doc th{background:#162032}
.ssn-md-doc blockquote{margin:12px 0;padding:6px 14px;border-left:3px solid #38bdf8;color:#94a3b8;background:#0f172a}
.ssn-md-doc a{color:#38bdf8}`;

const OVERLAY_SCRIPT = `(() => {
  const stage = document.getElementById('ssn-stage');
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = host.attachShadow({ mode: 'open' });
  let inspectOn = true, activeTarget = null;
  root.innerHTML = \`<style>
    :host{all:initial;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;color:#e2e8f0}
    .bar{position:fixed;top:0;left:0;right:0;height:46px;background:#0f172a;border-bottom:1px solid #1e293b;display:flex;align-items:center;gap:10px;padding:0 16px;z-index:2147483645}
    .title{font-size:13px;font-weight:600;color:#f8fafc;margin-right:auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .pill{font-size:11px;padding:3px 9px;border-radius:99px;background:#1e293b;color:#94a3b8}
    button{font:600 12px system-ui,sans-serif;border-radius:6px;padding:5px 11px;cursor:pointer;border:1px solid #334155;background:#1e293b;color:#e2e8f0}
    button.ok{border-color:#16a34a;background:#14532d;color:#dcfce7}
    button.warn{border-color:#d97706;background:#78350f;color:#fef3c7}
    .box{position:fixed;pointer-events:none;border:2px solid #38bdf8;background:rgba(56,189,248,.12);border-radius:4px;display:none;z-index:2147483644}
    .drawer{position:fixed;right:16px;bottom:16px;width:320px;background:#0f172a;border:1px solid #334155;border-radius:10px;padding:12px;display:none;z-index:2147483646;box-shadow:0 12px 32px rgba(0,0,0,.5)}
    .meta{font:11px ui-monospace,monospace;color:#38bdf8;margin-bottom:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    textarea{width:100%;min-height:68px;background:#090d16;color:#f8fafc;border:1px solid #334155;border-radius:6px;padding:8px;font:12.5px system-ui,sans-serif;box-sizing:border-box}
    .row{display:flex;justify-content:flex-end;gap:8px;margin-top:8px}
  </style>
  <header class="bar">
    <span class="title" id="file-label"></span>
    <span class="pill" id="count-pill">0 notes</span>
    <button type="button" id="toggle-btn">Inspect: ON</button>
    <button type="button" class="warn" id="changes-btn">Request Changes</button>
    <button type="button" class="ok" id="approve-btn">Approve</button>
  </header>
  <div class="box" id="hl"></div>
  <section class="drawer" id="drawer">
    <div class="meta" id="target-meta"></div>
    <textarea id="note-input" placeholder="Describe the required change..."></textarea>
    <div class="row"><button type="button" id="cancel-btn">Cancel</button><button type="button" class="ok" id="save-btn">Save Note</button></div>
  </section>\`;

  root.getElementById('file-label').textContent = document.body.dataset.ssnTarget || 'SSN Review Canvas';
  const hl = root.getElementById('hl'), drawer = root.getElementById('drawer');
  const noteInput = root.getElementById('note-input'), countPill = root.getElementById('count-pill');
  const selectorOf = (el) => {
    const parts = [];
    for (let cur = el, d = 0; cur && cur !== stage && cur.nodeType === 1 && d < 6; cur = cur.parentElement, d++) {
      if (cur.id) { parts.unshift('#' + cur.id); break; }
      if (cur.dataset && cur.dataset.nodeId) { parts.unshift('[data-node-id="' + cur.dataset.nodeId + '"]'); break; }
      let nth = 1, sib = cur;
      while ((sib = sib.previousElementSibling)) if (sib.tagName === cur.tagName) nth++;
      parts.unshift(cur.tagName.toLowerCase() + ':nth-of-type(' + nth + ')');
    }
    return parts.join(' > ') || 'stage';
  };
  const refreshState = async () => {
    const data = await (await fetch('/api/state')).json();
    countPill.textContent = (data.annotations?.length || 0) + ' notes' + (data.verdict ? ' · ' + data.verdict.decision : '');
  };
  root.getElementById('toggle-btn').onclick = (ev) => { inspectOn = !inspectOn; ev.target.textContent = 'Inspect: ' + (inspectOn ? 'ON' : 'OFF'); hl.style.display = 'none'; };
  stage.addEventListener('mousemove', (ev) => {
    if (!inspectOn || drawer.style.display === 'block') return;
    const el = ev.target;
    if (!el || el === stage) { hl.style.display = 'none'; return; }
    const r = el.getBoundingClientRect();
    Object.assign(hl.style, { display: 'block', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  });
  stage.addEventListener('click', (ev) => {
    if (!inspectOn || !ev.target || ev.target === stage) return;
    ev.preventDefault();
    const sel = String(window.getSelection?.() || '').trim().slice(0, 500);
    activeTarget = { kind: sel ? 'text' : 'element', selector: selectorOf(ev.target), quote: sel || (ev.target.textContent || '').trim().slice(0, 180) };
    root.getElementById('target-meta').textContent = activeTarget.selector + (activeTarget.quote ? ' · "' + activeTarget.quote.slice(0, 48) + '"' : '');
    noteInput.value = ''; drawer.style.display = 'block'; noteInput.focus();
  });
  root.getElementById('cancel-btn').onclick = () => { drawer.style.display = 'none'; activeTarget = null; };
  root.getElementById('save-btn').onclick = async () => {
    const comment = noteInput.value.trim();
    if (!comment || !activeTarget) return;
    await fetch('/api/annotations', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...activeTarget, comment }) });
    drawer.style.display = 'none'; activeTarget = null; await refreshState();
  };
  const sendVerdict = async (decision) => {
    await fetch('/api/verdict', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ decision }) });
    await refreshState();
  };
  root.getElementById('approve-btn').onclick = () => sendVerdict('approved');
  root.getElementById('changes-btn').onclick = () => sendVerdict('changes_requested');
  new EventSource('/api/events').addEventListener('reload', () => window.location.reload());
  refreshState();
})();`;

function renderDiagramStage(raw) {
  const spec = parseDiagramSpec(raw);
  const head = spec.summary ? `<p><strong>Conclusion:</strong> ${escapeHtml(spec.summary)}</p>` : '';
  return `<section class="ssn-md-doc"><h1>${escapeHtml(spec.title)}</h1>${head}${compileDiagramSvg(spec)}</section>`;
}

export function buildCanvasPage({ title = 'SSN Review Canvas', filePath = '', mode = 'markdown', content = '' } = {}) {
  const isDiagram = mode === 'diagram' || /\.diagram\.(?:json|md)$/i.test(filePath);
  const stageBody = isDiagram ? renderDiagramStage(content) : (mode === 'html' ? String(content ?? '') : renderMarkdownDocument(content));
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title><style>${STAGE_CSS}</style></head><body data-ssn-target="${escapeHtml(filePath)}"><main id="ssn-stage">${stageBody}</main><script>${OVERLAY_SCRIPT}</script></body></html>`;
}
