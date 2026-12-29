function parseColor(input) {
  if (input && typeof input === 'object') {
    return { r: Number(input.r) || 0, g: Number(input.g) || 0, b: Number(input.b) || 0, a: input.a === undefined ? 1 : Number(input.a) };
  }
  const str = String(input || '').trim().toLowerCase();
  const hex = str.match(/^#([0-9a-f]{3,8})$/);
  if (hex) {
    const h = hex[1];
    if (h.length === 3 || h.length === 4) {
      return { r: parseInt(h[0] + h[0], 16), g: parseInt(h[1] + h[1], 16), b: parseInt(h[2] + h[2], 16), a: h[3] ? parseInt(h[3] + h[3], 16) / 255 : 1 };
    }
    if (h.length === 6 || h.length === 8) {
      return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1 };
    }
  }
  const rgb = str.match(/^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)$/);
  if (rgb) return { r: Number(rgb[1]), g: Number(rgb[2]), b: Number(rgb[3]), a: rgb[4] === undefined ? 1 : Number(rgb[4]) };
  throw new Error(`Unsupported color value: ${input}`);
}

function blendRgba(fg, bg) {
  const a = fg.a + bg.a * (1 - fg.a);
  if (a <= 0) return { r: 255, g: 255, b: 255, a: 1 };
  return {
    r: (fg.r * fg.a + bg.r * bg.a * (1 - fg.a)) / a,
    g: (fg.g * fg.a + bg.g * bg.a * (1 - fg.a)) / a,
    b: (fg.b * fg.a + bg.b * bg.a * (1 - fg.a)) / a,
    a,
  };
}

function relativeLuminance({ r, g, b }) {
  const lin = (c) => {
    const s = Math.max(0, Math.min(255, c)) / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function evaluateContrastRatio(fg, bg) {
  const back = blendRgba(parseColor(bg), { r: 255, g: 255, b: 255, a: 1 });
  const fore = blendRgba(parseColor(fg), back);
  const l1 = relativeLuminance(fore);
  const l2 = relativeLuminance(back);
  const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  return Math.round(ratio * 100) / 100;
}

export const BROWSER_LAYOUT_TOKEN_EXPR = `(() => {
  const issues = [];
  const doc = document.documentElement;
  const rootOverflow = [doc, document.body].filter(Boolean).some((n) => ['hidden', 'clip'].includes(getComputedStyle(n).overflowX));
  if (doc.scrollWidth > innerWidth + 2 && !rootOverflow) {
    issues.push({ rule: 'horizontal-overflow', detail: doc.scrollWidth + 'px > ' + innerWidth + 'px' });
  }
  for (const img of document.images) {
    if (img.complete && img.naturalWidth === 0) issues.push({ rule: 'broken-image', detail: img.getAttribute('src') || 'img' });
  }
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const toRgba = (v) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = 'rgba(0,0,0,0)'; ctx.fillStyle = v; ctx.fillRect(0, 0, 1, 1); const d = ctx.getImageData(0, 0, 1, 1).data; return { r: d[0], g: d[1], b: d[2], a: d[3] / 255 }; };
  const lum = ({ r, g, b }) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const blend = (fg, bg) => { const a = fg.a + bg.a * (1 - fg.a); return a ? { r: (fg.r * fg.a + bg.r * bg.a * (1 - fg.a)) / a, g: (fg.g * fg.a + bg.g * bg.a * (1 - fg.a)) / a, b: (fg.b * fg.a + bg.b * bg.a * (1 - fg.a)) / a, a } : { r: 255, g: 255, b: 255, a: 1 }; };
  const resolveBg = (el) => {
    const stack = [];
    for (let p = el; p; p = p.parentElement) {
      const st = getComputedStyle(p);
      if (st.backgroundImage && st.backgroundImage !== 'none') return null;
      const col = toRgba(st.backgroundColor);
      if (col.a > 0) stack.push(col);
      if (col.a >= 0.99) break;
    }
    let acc = { r: 255, g: 255, b: 255, a: 1 };
    for (let i = stack.length - 1; i >= 0; i--) acc = blend(stack[i], acc);
    return acc;
  };
  const colors = new Set(), fonts = new Set(), fontSizes = new Set(), radii = new Set(), spacings = new Set();
  for (const el of document.body ? document.body.querySelectorAll('*') : []) {
    const st = getComputedStyle(el), rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0 || st.display === 'none' || st.visibility === 'hidden') continue;
    if (st.color) colors.add(st.color);
    if (st.backgroundColor && st.backgroundColor !== 'rgba(0, 0, 0, 0)') colors.add(st.backgroundColor);
    if (st.fontFamily) fonts.add(st.fontFamily.split(',')[0].trim().replace(/^["']|["']$/g, ''));
    if (st.fontSize) fontSizes.add(st.fontSize);
    if (st.borderRadius && st.borderRadius !== '0px') radii.add(st.borderRadius);
    if (st.gap && st.gap !== 'normal' && st.gap !== '0px') spacings.add(st.gap);

    const ownText = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
    const fsPx = parseFloat(st.fontSize) || 0;
    const weight = parseInt(st.fontWeight, 10) || 400;
    if (ownText.length >= 2 && fsPx > 0) {
      if (fsPx < 11) issues.push({ rule: 'tiny-text', detail: el.tagName.toLowerCase() + ' ' + fsPx + 'px' });
      const bg = resolveBg(el);
      if (bg) {
        const fg = blend(toRgba(st.color), bg);
        const l1 = lum(fg), l2 = lum(bg);
        const cr = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
        const minCr = (fsPx >= 24 || (fsPx >= 18.66 && weight >= 700)) ? 3.0 : 4.5;
        if (cr < minCr) issues.push({ rule: 'low-contrast', detail: el.tagName.toLowerCase() + ' ' + cr.toFixed(2) + ':1' });
      }
    }
    if (innerWidth <= 480 && el.matches('input:not([type=hidden]),textarea,select') && fsPx > 0 && fsPx < 16) {
      issues.push({ rule: 'mobile-input-zoom', detail: el.tagName.toLowerCase() + ' ' + fsPx + 'px' });
    }
    const proseLink = el.tagName === 'A' && st.display === 'inline' && el.closest('p,li,blockquote,td,dd,figcaption');
    if (innerWidth <= 480 && el.matches('a,button,input:not([type=hidden]),select') && !proseLink && (rect.width < 44 || rect.height < 44)) {
      issues.push({ rule: 'small-tap-target', detail: el.tagName.toLowerCase() + ' ' + Math.round(rect.width) + 'x' + Math.round(rect.height) });
    }
    if (rect.top < innerHeight && rect.bottom > 0 && rect.width >= 40 && parseFloat(st.opacity) <= 0.05 && (ownText.length >= 4 || el.tagName === 'IMG')) {
      issues.push({ rule: 'invisible-above-fold', detail: el.tagName.toLowerCase() });
    }
  }
  const customProperties = {};
  const rootStyle = getComputedStyle(doc);
  for (let i = 0; i < rootStyle.length; i++) {
    const prop = rootStyle[i];
    if (prop.startsWith('--')) customProperties[prop] = rootStyle.getPropertyValue(prop).trim();
  }
  return {
    viewport: { width: innerWidth, height: innerHeight, scrollWidth: doc.scrollWidth, scrollHeight: doc.scrollHeight },
    issues,
    tokens: {
      customProperties,
      colors: [...colors].slice(0, 24),
      fonts: [...fonts].slice(0, 10),
      fontSizes: [...fontSizes].slice(0, 16),
      radii: [...radii].slice(0, 12),
      spacings: [...spacings].slice(0, 12),
    },
  };
})()`;

export const BROWSER_SEO_SNAPSHOT_EXPR = `(() => {
  const meta = (sel) => document.querySelector(sel)?.getAttribute('content')?.trim() || '';
  const visible = (el) => { const st = getComputedStyle(el), r = el.getBoundingClientRect(); return st.display !== 'none' && st.visibility !== 'hidden' && r.width > 0 && r.height > 0; };
  const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(visible);
  const imgs = [...document.images].filter((img) => visible(img) && img.getAttribute('role') !== 'presentation' && img.getAttribute('aria-hidden') !== 'true');
  const links = [...document.querySelectorAll('a[href]')].filter(visible);
  return {
    lang: document.documentElement.getAttribute('lang')?.trim() || '',
    title: document.title?.trim() || '',
    description: meta('meta[name="description"]'),
    viewportMeta: meta('meta[name="viewport"]'),
    robots: [meta('meta[name="robots"]'), meta('meta[name="googlebot"]')].filter(Boolean).join(','),
    canonicals: [...document.querySelectorAll('link[rel="canonical"]')].map((l) => l.getAttribute('href')?.trim() || '').filter(Boolean),
    og: { title: meta('meta[property="og:title"]'), description: meta('meta[property="og:description"]'), image: meta('meta[property="og:image"]') },
    h1Count: headings.filter((h) => h.tagName === 'H1').length,
    headingLevels: headings.map((h) => Number(h.tagName[1])),
    imagesMissingAlt: imgs.filter((img) => !img.hasAttribute('alt')).length,
    badLinks: links.filter((a) => /^javascript:/i.test(a.getAttribute('href') || '') || !((a.textContent || '').trim() || a.getAttribute('aria-label'))).length,
    jsonLdBlocks: [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => s.textContent || ''),
  };
})()`;

export function evaluateSeoSnapshot(snap = {}) {
  const issues = [];
  const add = (rule, detail) => issues.push({ rule, detail });
  if (!snap.lang || !/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(snap.lang)) add('html-lang', 'Missing or invalid <html lang> attribute');
  const titleLen = (snap.title || '').length;
  if (titleLen < 10 || titleLen > 70) add('title-length', `Document title length ${titleLen} outside 10..70 chars`);
  const descLen = (snap.description || '').length;
  if (descLen < 50 || descLen > 170) add('meta-description', `Meta description length ${descLen} outside 50..170 chars`);
  if (!snap.viewportMeta) add('meta-viewport', 'Missing <meta name="viewport">');
  if (/\b(?:noindex|none)\b/i.test(snap.robots || '')) add('robots-noindex', `Indexing blocked by robots directive (${snap.robots})`);
  const cans = Array.isArray(snap.canonicals) ? snap.canonicals : [];
  if (cans.length !== 1 || !/^https?:\/\//i.test(cans[0])) add('canonical-url', 'Expected exactly one absolute HTTP(S) canonical link');
  if (!snap.og?.title || !snap.og?.description || !/^https?:\/\//i.test(snap.og?.image || '')) add('opengraph-tags', 'Incomplete OpenGraph og:title, og:description, or absolute og:image');
  if (snap.h1Count !== 1) add('h1-count', `Expected exactly 1 visible <h1>, found ${snap.h1Count ?? 0}`);
  const levels = Array.isArray(snap.headingLevels) ? snap.headingLevels : [];
  for (let i = 1; i < levels.length; i++) {
    if (levels[i] > levels[i - 1] + 1) { add('heading-hierarchy', `Skipped heading level h${levels[i - 1]} -> h${levels[i]}`); break; }
  }
  if ((snap.imagesMissingAlt || 0) > 0) add('image-alt', `${snap.imagesMissingAlt} visible image(s) missing alt attribute`);
  if ((snap.badLinks || 0) > 0) add('crawlable-links', `${snap.badLinks} anchor(s) use javascript: href or lack accessible text`);
  for (const raw of snap.jsonLdBlocks || []) {
    try {
      const parsed = JSON.parse(raw);
      const valid = parsed && typeof parsed === 'object' && /schema\.org/i.test(String(parsed['@context'] || '')) && Boolean(parsed['@type'] || parsed['@graph']);
      if (!valid) add('json-ld', 'JSON-LD block missing schema.org @context or @type/@graph');
    } catch {
      add('json-ld', 'Malformed JSON-LD script block');
    }
  }
  return { ok: issues.length === 0, score: Math.max(0, 100 - issues.length * 10), issues };
}
