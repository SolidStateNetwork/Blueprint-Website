---
name: ssn-visual-audit
description: "Pure-Blood blood-browser v0.1.12 visual audit CLI for multi-viewport layout, live CSS token extraction, 2x showcase card rendering, offline network airgap guard, and light/dark WCAG 2.1 AA contrast."
license: MIT
---

# SSN Pure-Blood Headless CDP Visual, Airgap & WCAG Auditor

Capture multi-viewport PNG screenshots (`1440x900` desktop and `390x844` mobile), enforce zero external network requests, audit rendered DOM structure and horizontal overflow, and verify light & dark WCAG 2.1 AA contrast plus geometry-caliper rules using the pure-Blood loopback HTTP static server and `blood-browser v0.1.12` auditor in [`.agents/ssn/site/ui_verify.blood`](../../../.agents/ssn/site/ui_verify.blood) and [`.agents/ssn/site/ui_caliper_js.blood`](../../../.agents/ssn/site/ui_caliper_js.blood).

## 1. Run Verification

Build the static site first, then execute the native Blood `blood-browser` auditor:

```sh
blood run site.main
blood run ssn.site.ui_verify.main
```

To audit specific routes only:

```sh
blood run ssn.site.ui_verify.main / /impressum
```

For manual browser inspection, launch the loopback static server:

```sh
blood preview 4321
```

## 2. Checks Performed Per Route & Viewport

1. **Auto-route discovery:** Scans `dist/**/*.html` and sorts `/` first and `/404` last.
2. **Screenshots:** Captures full-page PNGs into `test-results/shots/<slug>-{desktop-1440,mobile-390}.png` and writes `test-results/ui-verify-summary.md`.
3. **Airgap & Runtime Hygiene:** Records any external HTTP/HTTPS request, 404/500 asset response, or runtime JS exception; fails non-zero if any occur.
4. **DOM, SEO & WCAG 2.1 AA (Light + Dark):**
   - Viewport meta tag, `<html lang>`, non-empty `<title>`, exactly one `<h1>`, exactly one `<main>`, labeled `<nav>` regions, strict heading order, image `alt`/`dimensions`, valid in-page `#anchor` targets, zero executable `<script>` tags.
   - Zero horizontal overflow (`scrollWidth <= innerWidth`).
   - Settled computed contrast (`0.04045` sRGB cutoff matching `ui.tokens`) `>= 4.5:1` for body text and `>= 3.0:1` for large text in both default light and `[data-theme="dark"]` modes (temporarily disabling CSS transitions while sampling).
   - Static helper `ssn.visual_audit.audit_html_seo` delegates contrast math to `ui.tokens`, verifies unique `id` attributes, and checks Capo.js `<head>` order (`charset` and `viewport` before stylesheet).
5. **10 Web-Adapted Layout Caliper Checks (`ui_caliper_js.blood`):**
   - `duplicate-id` (unique `[id]` values across document)
   - `ui-border-low-contrast` (`>= 3.0:1` form input/textarea/select boundary contrast)
   - `zero-size-interactive` (enabled visible interactive controls must have `> 0x0` box)
   - `small-tap` (`>= 44x44px` mobile `<= 480px`, `>= 24x24px` desktop, excluding inline prose links and `1x1` `.sr-only` skip links)
   - `text-below-min` (visible text `>= 11px`, mobile inputs `>= 16px`)
   - `focus-in-hidden` (no focusable control inside `aria-hidden="true"` or `opacity <= 0.02`)
   - `pill-pad-asymmetry` (`|paddingLeft - paddingRight| <= 3px` on text buttons)
   - `concentric-radius` (`|r_in - max(0, r_out - inset)| <= 2.5px` on nested non-pill rounded boxes)
   - `row-alignment-drift` (`<= 3.5px` vertical-center drift inside centered single-line flex rows)
   - `sibling-overlap` (`<= 1.5px²` pairwise overlap between flow interactive siblings) & `clip-slice` (no clipped leaf text inside `overflow: hidden/clip` boxes)
6. **Custom Browser Binary:** Set `BLOOD_BROWSER_BIN` to override `blood-browser v0.1.12` auto-detection (`~/.local/bin/blood-browser`, `~/.blood/bin/blood-browser`, `/usr/local/bin/blood-browser`).

## 3. Standalone CLI: Live CSS Tokens & 2x Showcase Card

Use `ssn.visual_audit.main` for single-file token extraction, SEO audits, WCAG spot checks, and `1200x630` showcase card PNG rendering via headless visual audit:

```sh
blood run ssn.visual_audit.main -- --html dist/index.html --tokens --seo --json
blood run ssn.visual_audit.main -- --showcase --title "Blueprint" --subtitle "Pure Blood" --out-dir test-results/shots
blood run ssn.visual_audit.main -- --fg "#141413" --bg "#f2f2f0"
```
