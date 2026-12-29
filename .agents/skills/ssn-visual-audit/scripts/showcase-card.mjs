import fs from 'node:fs';
import path from 'node:path';

export const CARD_RATIOS = Object.freeze({
  '16:9': [1600, 900],
  '4:3': [1440, 1080],
  '1:1': [1200, 1200],
});

export const CARD_THEMES = Object.freeze({
  'ssn-dark': { bg: '#090D16', fg: '#F8FAFC', surface: '#111827', muted: '#94A3B8', accent: '#38BDF8', border: '#1E293B', grid: true },
  'ssn-slate': { bg: '#0F172A', fg: '#F1F5F9', surface: '#1E293B', muted: '#CBD5E1', accent: '#22D3EE', border: '#334155', grid: false },
  'warm-paper': { bg: '#F7F4EC', fg: '#191815', surface: '#FFFFFF', muted: '#5C584F', accent: '#B45309', border: '#E4DFD3', grid: false },
  'light-grid': { bg: '#F8FAFC', fg: '#0F172A', surface: '#FFFFFF', muted: '#475569', accent: '#2563EB', border: '#CBD5E1', grid: true },
});

const IMAGE_MIMES = Object.freeze({
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
});

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
  ));
}

export function sanitizeCardId(raw, fallback = 'card') {
  const cleaned = String(raw ?? '')
    .trim()
    .replace(/[^A-Za-z0-9._-]/g, '-')
    .replace(/\.{2,}/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '')
    .replace(/-+/g, '-');
  return cleaned || fallback;
}

function resolveLocalImageDataUri(imageRef, rootDir) {
  if (!imageRef || typeof imageRef !== 'string') return '';
  const trimmed = imageRef.trim();
  if (/^data:image\//i.test(trimmed)) return trimmed;
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) {
    throw new Error(`External image URLs are disallowed in offline showcase cards: ${trimmed}`);
  }
  const baseRoot = fs.realpathSync(path.resolve(rootDir));
  const candidate = path.resolve(baseRoot, trimmed);
  if (!fs.existsSync(candidate) || fs.lstatSync(candidate).isSymbolicLink()) return '';
  const realTarget = fs.realpathSync(candidate);
  const rel = path.relative(baseRoot, realTarget);
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error(`Showcase image path escapes root directory: ${trimmed}`);
  }
  const mime = IMAGE_MIMES[path.extname(realTarget).toLowerCase()];
  if (!mime) return '';
  return `data:${mime};base64,${fs.readFileSync(realTarget).toString('base64')}`;
}

export function renderShowcaseHtml(spec = {}, root = process.cwd()) {
  const theme = CARD_THEMES[spec.theme] || CARD_THEMES['ssn-dark'];
  const [width, height] = CARD_RATIOS[spec.ratio] || CARD_RATIOS['16:9'];
  const imageUri = resolveLocalImageDataUri(spec.image, root);
  const bullets = Array.isArray(spec.bullets) ? spec.bullets.slice(0, 5) : [];
  const metrics = Array.isArray(spec.metrics) ? spec.metrics.slice(0, 4) : [];
  const layout = spec.layout || 'hero';

  let contentHtml;
  if (layout === 'split-compare' || layout === 'before-after') {
    contentHtml = `<section class="grid2">
      <div class="card"><h3>${escapeHtml(spec.leftTitle || 'Baseline')}</h3><p>${escapeHtml(spec.leftBody || '')}</p></div>
      <div class="card accent"><h3>${escapeHtml(spec.rightTitle || 'SSN Clean-Room')}</h3><p>${escapeHtml(spec.rightBody || '')}</p></div>
    </section>`;
  } else if (layout === 'metrics' && metrics.length) {
    contentHtml = `<section class="metrics">${metrics.map((m) => `<div class="card accent"><div class="val">${escapeHtml(m.value)}</div><div class="lbl">${escapeHtml(m.label)}</div></div>`).join('')}</section>`;
  } else {
    const listHtml = bullets.length ? `<ul>${bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>` : '';
    const imgHtml = imageUri ? `<img src="${escapeHtml(imageUri)}" alt="${escapeHtml(spec.title || 'Showcase preview')}">` : '';
    contentHtml = `<section class="${imageUri ? 'grid2' : 'single'}"><div>${listHtml}</div>${imgHtml}</section>`;
  }

  const gridBg = theme.grid
    ? `radial-gradient(${theme.border} 1px, transparent 1px)`
    : 'none';

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(spec.title || 'SSN Showcase')}</title><style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{width:${width}px;height:${height}px;background:${theme.bg};background-image:${gridBg};background-size:24px 24px;color:${theme.fg};font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;padding:64px;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden}
    .eyebrow{font-size:15px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:${theme.accent};margin-bottom:14px}
    h1{font-size:52px;line-height:1.12;letter-spacing:-.02em;margin-bottom:16px}
    .subtitle{font-size:22px;line-height:1.45;color:${theme.muted};max-width:70ch}
    .grid2{display:grid;grid-template-columns:1fr 1fr;gap:32px;align-items:stretch;margin-top:32px;flex:1}
    .single{display:flex;align-items:center;margin-top:32px;flex:1}
    .metrics{display:grid;grid-template-columns:repeat(${Math.max(1, metrics.length)},1fr);gap:24px;margin-top:36px;flex:1;align-items:stretch}
    .card{background:${theme.surface};border:1px solid ${theme.border};border-radius:16px;padding:32px;display:flex;flex-direction:column;justify-content:center}
    .card.accent{border-color:${theme.accent}}
    .card h3{font-size:24px;margin-bottom:12px}
    .card p{font-size:19px;line-height:1.5;color:${theme.muted}}
    .val{font-size:48px;font-weight:700;color:${theme.accent};margin-bottom:8px}
    .lbl{font-size:18px;color:${theme.muted}}
    ul{list-style:none;display:grid;gap:16px;font-size:22px;line-height:1.4}
    li::before{content:"-> ";color:${theme.accent};font-weight:700;font-family:ui-monospace,monospace}
    img{width:100%;max-height:${height - 320}px;object-fit:contain;border-radius:14px;border:1px solid ${theme.border};background:${theme.surface}}
    footer{display:flex;justify-content:space-between;font-size:15px;color:${theme.muted};padding-top:20px;border-top:1px solid ${theme.border};margin-top:24px}
  </style></head><body>
    <header><div class="eyebrow">${escapeHtml(spec.eyebrow || 'SolidStateNetwork')}</div><h1>${escapeHtml(spec.title || 'SSN Blueprint')}</h1>${spec.subtitle ? `<p class="subtitle">${escapeHtml(spec.subtitle)}</p>` : ''}</header>
    ${contentHtml}
    <footer><span>${escapeHtml(spec.footerLeft || 'SolidStateNetwork')}</span><span>${escapeHtml(spec.footerRight || '')}</span></footer>
  </body></html>`;
}
