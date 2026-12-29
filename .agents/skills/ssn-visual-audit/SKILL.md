---
name: ssn-visual-audit
description: "Headless Chrome DevTools Protocol multi-viewport layout, offline network airgap guard, WCAG 2.1 AA contrast, CSS token extraction, technical SEO audit, and 2x showcase card renderer."
license: MIT
---

# SSN Headless CDP Visual, WCAG, Offline Airgap, Token & SEO Auditor

Capture multi-viewport PNG screenshots, enforce zero external network leakage via CDP URL blocking, audit rendered DOM layout and WCAG 2.1 AA contrast, extract live CSS design tokens, validate technical SEO metadata, and render `@2x` product showcase cards using Node 22 native `WebSocket` and a local Chrome, Chromium, or Edge binary.

## 1. Multi-Viewport Layout, WCAG, Airgap, Token & SEO Audit

Run [scripts/visual-audit.mjs](scripts/visual-audit.mjs) (backed by [scripts/dom-wcag-seo.mjs](scripts/dom-wcag-seo.mjs) and [../../lib/ssn-cdp.mjs](../../lib/ssn-cdp.mjs)) against a local HTML file or running loopback dev server:

```bash
node .agents/skills/ssn-visual-audit/scripts/visual-audit.mjs ./dist/index.html --size desktop,mobile --dpr 2 --offline --tokens --seo --strict --out ./shots --json
```

### Supported Flags

- `--size <list>`: comma-separated viewports (`desktop` = `1440x900`, `tablet` = `768x1024`, `mobile` = `390x844`, or custom `WxH`).
- `--dpr <n>`: device scale factor (`1` or `2`, default `1` for audits, `2` for showcase cards).
- `--full`: capture full document scroll height (capped at `16384px`).
- `--offline` / `--allow-network`: block non-loopback `http://*`, `https://*`, `ws://*`, and `wss://*` requests via CDP (`--offline` is enabled by default for local HTML files and `--card`; pass `--allow-network` to permit remote assets on live URLs). Any attempted external request records `external-network-blocked` and fails `--strict`.
- `--tokens`: extract `:root` CSS custom properties (`--*`), computed palette colors, font families, font-size scale, border radii, and spacing tokens from the live DOM.
- `--seo`: evaluate `<html lang>`, `<title>`, meta `description`, `viewport`, `robots`, canonical URL, OpenGraph tags, heading hierarchy, image `alt` coverage, crawlable links, and JSON-LD `schema.org` blocks.
- `--out <dir>`: output directory for PNG captures and `audit-report.json` (default `./shots`).
- `--strict`: exit non-zero when layout, image, console, contrast, external network, or `--seo` issues are detected.
- `--dry-run`: validate arguments, target resolution, and browser availability without launching a headless browser.
- `CHROME_PATH`: optional environment override pointing to a local Chrome, Chromium, or Edge executable.

## 2. Offline `@2x` Showcase Card Rendering

Render `@2x` hero, split-comparison, metric, or changelog cards from a JSON specification via [scripts/showcase-card.mjs](scripts/showcase-card.mjs) with zero external fonts or network calls:

```bash
node .agents/skills/ssn-visual-audit/scripts/visual-audit.mjs --card ./cards.spec.json --out ./shots --json
```
