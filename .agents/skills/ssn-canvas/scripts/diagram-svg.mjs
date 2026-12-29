// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SolidStateNetwork

const VALID_KINDS = new Set(['architecture', 'workflow', 'sequence', 'pr-delta', 'explainer']);
const FORBIDDEN_VERDICT_RE = /\b(?:100%\s*safe|guaranteed\s*safe|safe\s+to\s+merge|low[\s-]risk\s+pr|zero[\s-]risk|verified\s+mergeable)\b/i;
const CHANGE_PALETTE = Object.freeze({
  added: { stroke: '#22c55e', fill: '#052e16', badge: '+' },
  modified: { stroke: '#f59e0b', fill: '#451a03', badge: '~' },
  removed: { stroke: '#f43f5e', fill: '#4c0519', badge: '-', dash: '5 4' },
  unchanged: { stroke: '#475569', fill: '#0f172a', badge: '' },
});
const ROLE_GLYPHS = Object.freeze({
  client: '<rect x="0" y="1" width="12" height="9" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><line x1="3" y1="12" x2="9" y2="12" stroke="currentColor" stroke-width="1.5"/>',
  service: '<polygon points="6,0 12,3.5 12,10.5 6,14 0,10.5 0,3.5" fill="none" stroke="currentColor" stroke-width="1.5"/>',
  storage: '<ellipse cx="6" cy="3" rx="5.5" ry="2.2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M0.5,3v7c0,1.2,2.5,2.2,5.5,2.2s5.5-1,5.5-2.2V3" fill="none" stroke="currentColor" stroke-width="1.5"/>',
  queue: '<rect x="0" y="2" width="12" height="9" rx="4" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="4" cy="6.5" r="1" fill="currentColor"/><circle cx="8" cy="6.5" r="1" fill="currentColor"/>',
  security: '<path d="M6,0 L11.5,2.5 V6.8 C11.5,10.2 9,12.6 6,13.8 C3,12.6 0.5,10.2 0.5,6.8 V2.5 Z" fill="none" stroke="currentColor" stroke-width="1.5"/>',
  external: '<circle cx="6" cy="6.5" r="5.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="2.5 2"/>',
});

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function assertNoRiskVerdict(text, field) {
  if (FORBIDDEN_VERDICT_RE.test(String(text || ''))) {
    throw new Error(`Disallowed risk-opinion claim in ${field}: report structural facts only`);
  }
}

export function parseDiagramSpec(raw) {
  let obj = raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed.startsWith('{')) {
      obj = JSON.parse(trimmed);
    } else {
      obj = { kind: 'architecture', title: 'Architecture Map', summary: '', reasons: [], nodes: [], edges: [] };
      for (const line of trimmed.split(/\r?\n/)) {
        const t = line.trim();
        if (!t || t.startsWith('# ')) { if (t.startsWith('# ')) obj.title = t.slice(2).trim(); continue; }
        if (t.startsWith('@kind ')) obj.kind = t.slice(6).trim();
        else if (t.startsWith('@title ')) obj.title = t.slice(7).trim();
        else if (t.startsWith('@summary ')) obj.summary = t.slice(9).trim();
        else if (t.startsWith('- ')) obj.reasons.push(t.slice(2).trim());
        else if (t.startsWith('|') && t.endsWith('|')) {
          const cells = t.slice(1, -1).split('|').map((c) => c.trim());
          if (cells[0].includes('>')) {
            const [from, to] = cells[0].split('>').map((s) => s.trim());
            obj.edges.push({ from, to, label: cells[1] || '', change: cells[2] || '' });
          } else if (cells[0] && !/^:?-{2,}/.test(cells[0])) {
            obj.nodes.push({ id: cells[0], label: cells[1] || cells[0], role: cells[2] || 'service', change: cells[3] || '', source: cells[4] || '' });
          }
        }
      }
    }
  }
  if (!obj || typeof obj !== 'object') throw new Error('Diagram spec must be an object or string');
  const kind = String(obj.kind || 'architecture').toLowerCase();
  if (!VALID_KINDS.has(kind)) throw new Error(`Unsupported diagram kind: ${kind}`);
  assertNoRiskVerdict(obj.title, 'title');
  assertNoRiskVerdict(obj.summary, 'summary');

  const nodes = (Array.isArray(obj.nodes) ? obj.nodes : []).map((n, idx) => {
    const id = String(n.id || `n${idx + 1}`).trim();
    assertNoRiskVerdict(n.label, `node(${id})`);
    return {
      id,
      label: String(n.label || id).slice(0, 48),
      role: ROLE_GLYPHS[n.role] ? n.role : 'service',
      change: CHANGE_PALETTE[n.change] ? n.change : (kind === 'pr-delta' ? 'unchanged' : ''),
      source: String(n.source || '').slice(0, 120),
      detail: String(n.detail || '').slice(0, 240),
    };
  });
  if (!nodes.length) throw new Error('Diagram spec requires at least one node');
  const nodeIds = new Set(nodes.map((n) => n.id));
  const edges = (Array.isArray(obj.edges) ? obj.edges : [])
    .filter((e) => nodeIds.has(e.from) && nodeIds.has(e.to))
    .map((e) => {
      assertNoRiskVerdict(e.label, `edge(${e.from}->${e.to})`);
      return { from: e.from, to: e.to, label: String(e.label || '').slice(0, 40), change: CHANGE_PALETTE[e.change] ? e.change : '' };
    });

  return {
    kind,
    title: String(obj.title || 'SSN System Map').slice(0, 96),
    summary: String(obj.summary || '').slice(0, 360),
    reasons: (Array.isArray(obj.reasons) ? obj.reasons : []).map((r) => String(r).slice(0, 180)).slice(0, 4),
    nodes,
    edges,
  };
}

function layoutRanks(nodes, edges) {
  const rank = new Map(nodes.map((n) => [n.id, 0]));
  for (let pass = 0; pass < Math.min(nodes.length, 12); pass++) {
    for (const e of edges) {
      if (e.from !== e.to) rank.set(e.to, Math.min(10, Math.max(rank.get(e.to) || 0, (rank.get(e.from) || 0) + 1)));
    }
  }
  const cols = new Map();
  for (const n of nodes) {
    const c = rank.get(n.id) || 0;
    cols.set(c, [...(cols.get(c) || []), n]);
  }
  return [...cols.entries()].sort((a, b) => a[0] - b[0]).map(([, list]) => list);
}

export function compileDiagramSvg(specInput) {
  const spec = parseDiagramSpec(specInput);
  const defs = '<defs><marker id="ssn-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,1 L9,5 L0,9 z" fill="#38bdf8"/></marker></defs>';

  if (spec.kind === 'sequence') {
    const stepX = 180, padX = 40, topY = 28, rowH = 52;
    const width = Math.max(520, padX * 2 + spec.nodes.length * stepX);
    const height = topY + 76 + Math.max(1, spec.edges.length) * rowH + 28;
    const cxOf = new Map(spec.nodes.map((n, i) => [n.id, padX + i * stepX + 75]));
    const actors = spec.nodes.map((n) => {
      const cx = cxOf.get(n.id);
      return `<g class="ssn-node" data-node-id="${esc(n.id)}" data-source="${esc(n.source)}"><line x1="${cx}" y1="${topY + 42}" x2="${cx}" y2="${height - 20}" stroke="#334155" stroke-dasharray="4 4"/><rect x="${cx - 70}" y="${topY}" width="140" height="42" rx="8" fill="#111827" stroke="#38bdf8" stroke-width="1.5"/><text x="${cx}" y="${topY + 26}" text-anchor="middle" fill="#f8fafc" font-size="13" font-weight="600">${esc(n.label)}</text></g>`;
    }).join('');
    const msgs = spec.edges.map((e, i) => {
      const x1 = cxOf.get(e.from), x2 = cxOf.get(e.to), y = topY + 78 + i * rowH;
      const mid = (x1 + x2) / 2;
      return `<g class="ssn-edge" data-from="${esc(e.from)}" data-to="${esc(e.to)}"><line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="#38bdf8" stroke-width="1.6" marker-end="url(#ssn-arr)"/><text x="${mid}" y="${y - 7}" text-anchor="middle" fill="#cbd5e1" font-size="11.5">${esc(e.label)}</text></g>`;
    }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(spec.title)}" style="font-family:system-ui,-apple-system,sans-serif;width:100%;height:auto;background:#090d16;border-radius:10px">${defs}${actors}${msgs}</svg>`;
  }

  const cols = layoutRanks(spec.nodes, spec.edges);
  const cardW = 190, cardH = 62, gapX = 76, gapY = 26, pad = 32;
  const maxRows = Math.max(1, ...cols.map((c) => c.length));
  const width = Math.max(520, pad * 2 + cols.length * cardW + Math.max(0, cols.length - 1) * gapX);
  const height = Math.max(220, pad * 2 + maxRows * cardH + Math.max(0, maxRows - 1) * gapY);
  const pos = new Map();
  cols.forEach((col, ci) => {
    const colH = col.length * cardH + (col.length - 1) * gapY;
    const startY = Math.round((height - colH) / 2);
    col.forEach((n, ri) => pos.set(n.id, { x: pad + ci * (cardW + gapX), y: startY + ri * (cardH + gapY) }));
  });

  const edgeSvg = spec.edges.map((e) => {
    const a = pos.get(e.from), b = pos.get(e.to);
    const x1 = a.x + cardW, y1 = a.y + cardH / 2, x2 = b.x, y2 = b.y + cardH / 2;
    const mx = Math.round((x1 + x2) / 2);
    const pal = CHANGE_PALETTE[e.change];
    const stroke = pal ? pal.stroke : '#38bdf8';
    const dash = pal?.dash ? ` stroke-dasharray="${pal.dash}"` : '';
    const d = x2 >= x1 ? `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}` : `M${a.x + cardW / 2},${a.y + cardH} Q${(a.x + b.x) / 2},${Math.max(a.y, b.y) + cardH + 36} ${b.x + cardW / 2},${b.y + cardH}`;
    const lbl = e.label ? `<text x="${mx}" y="${Math.round((y1 + y2) / 2) - 6}" text-anchor="middle" fill="#cbd5e1" font-size="11">${esc(e.label)}</text>` : '';
    return `<g class="ssn-edge" data-from="${esc(e.from)}" data-to="${esc(e.to)}"><path d="${d}" fill="none" stroke="${stroke}" stroke-width="1.7"${dash} marker-end="url(#ssn-arr)"/>${lbl}</g>`;
  }).join('');

  const nodeSvg = spec.nodes.map((n) => {
    const { x, y } = pos.get(n.id);
    const pal = CHANGE_PALETTE[n.change];
    const stroke = pal ? pal.stroke : '#334155';
    const fill = pal ? pal.fill : '#111827';
    const dash = pal?.dash ? ` stroke-dasharray="${pal.dash}"` : '';
    const badge = pal?.badge ? `<text x="${x + cardW - 14}" y="${y + 20}" text-anchor="middle" fill="${stroke}" font-size="13" font-weight="700">${pal.badge}</text>` : '';
    const src = n.source ? `<text x="${x + 14}" y="${y + 48}" fill="#94a3b8" font-size="10.5" font-family="ui-monospace,monospace">${esc(n.source.slice(0, 26))}</text>` : `<text x="${x + 14}" y="${y + 48}" fill="#64748b" font-size="10.5">${esc(n.role)}</text>`;
    return `<g class="ssn-node" data-node-id="${esc(n.id)}" data-source="${esc(n.source)}" data-detail="${esc(n.detail)}" style="cursor:pointer"><rect x="${x}" y="${y}" width="${cardW}" height="${cardH}" rx="10" fill="${fill}" stroke="${stroke}" stroke-width="1.6"${dash}/><g transform="translate(${x + 13},${y + 13})" color="#38bdf8">${ROLE_GLYPHS[n.role]}</g><text x="${x + 32}" y="${y + 25}" fill="#f8fafc" font-size="13" font-weight="600">${esc(n.label.slice(0, 21))}</text>${badge}${src}</g>`;
  }).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(spec.title)}" style="font-family:system-ui,-apple-system,sans-serif;width:100%;height:auto;background:#090d16;border-radius:10px">${defs}${edgeSvg}${nodeSvg}</svg>`;
}

export function renderDiagramHtml(specInput) {
  const spec = parseDiagramSpec(specInput);
  const svg = compileDiagramSvg(spec);
  const counts = { added: 0, modified: 0, removed: 0, unchanged: 0 };
  for (const n of spec.nodes) if (counts[n.change] !== undefined) counts[n.change] += 1;
  const deltaBar = spec.kind === 'pr-delta'
    ? `<div class="delta"><span>+${counts.added} added</span><span>~${counts.modified} modified</span><span>-${counts.removed} removed</span><span>${counts.unchanged} 1-hop context</span></div>`
    : '';
  const explainerBox = (spec.kind === 'explainer' || spec.summary)
    ? `<section class="explain"><strong>Conclusion:</strong> ${esc(spec.summary || spec.title)}${spec.reasons.length ? `<ul>${spec.reasons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}</section>`
    : '';

  return `<!doctype html><html lang="en" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(spec.title)}</title><style>
    *{box-sizing:border-box}body{margin:0;padding:24px;background:#0b101a;color:#e2e8f0;font:14px/1.5 system-ui,-apple-system,sans-serif}
    [data-theme="light"] body{background:#f8fafc;color:#0f172a}
    .shell{max-width:1160px;margin:0 auto}header{display:flex;align-items:center;gap:10px;margin-bottom:14px}
    h1{font-size:1.25rem;margin:0;margin-right:auto}.btn{padding:5px 10px;border-radius:6px;border:1px solid #334155;background:#1e293b;color:#f8fafc;cursor:pointer;font:600 12px system-ui,sans-serif}
    .explain{background:#111827;border-left:3px solid #38bdf8;padding:12px 16px;border-radius:8px;margin-bottom:14px}
    .delta{display:flex;gap:14px;font:600 12px ui-monospace,monospace;margin-bottom:12px;color:#94a3b8}
    .dim{opacity:.18;transition:opacity .12s}.ssn-node,.ssn-edge{transition:opacity .12s}#info{margin-top:10px;font:12px ui-monospace,monospace;color:#38bdf8;min-height:18px}
  </style></head><body><div class="shell"><header><h1>${esc(spec.title)}</h1><span id="lens-pill">Reach: All</span><button class="btn" id="reset-btn" type="button">Reset Lens</button><button class="btn" id="theme-btn" type="button">Theme</button></header>${explainerBox}${deltaBar}<div id="canvas">${svg}</div><div id="info">Click any component to trace upstream and downstream reach.</div></div><script>
    (() => {
      const nodes = [...document.querySelectorAll('.ssn-node')], edges = [...document.querySelectorAll('.ssn-edge')];
      const info = document.getElementById('info'), pill = document.getElementById('lens-pill');
      const clear = () => { nodes.forEach((n) => n.classList.remove('dim')); edges.forEach((e) => e.classList.remove('dim')); pill.textContent = 'Reach: All'; info.textContent = 'Click any component to trace upstream and downstream reach.'; };
      const walk = (start, dir) => {
        const seen = new Set([start]), q = [start];
        while (q.length) {
          const cur = q.shift();
          for (const e of edges) {
            const nxt = dir > 0 ? (e.dataset.from === cur ? e.dataset.to : null) : (e.dataset.to === cur ? e.dataset.from : null);
            if (nxt && !seen.has(nxt)) { seen.add(nxt); q.push(nxt); }
          }
        }
        return seen;
      };
      nodes.forEach((n) => n.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const id = n.dataset.nodeId, reach = new Set([...walk(id, 1), ...walk(id, -1)]);
        nodes.forEach((x) => x.classList.toggle('dim', !reach.has(x.dataset.nodeId)));
        edges.forEach((e) => e.classList.toggle('dim', !(reach.has(e.dataset.from) && reach.has(e.dataset.to))));
        pill.textContent = 'Reach: ' + id + ' (' + reach.size + ')';
        info.textContent = id + (n.dataset.source ? ' · ' + n.dataset.source : '') + (n.dataset.detail ? ' — ' + n.dataset.detail : '');
      }));
      document.getElementById('reset-btn').onclick = clear;
      document.getElementById('theme-btn').onclick = () => { document.documentElement.dataset.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; };
    })();
  </script></body></html>`;
}
