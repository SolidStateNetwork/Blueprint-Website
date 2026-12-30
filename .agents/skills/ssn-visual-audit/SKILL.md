---
name: ssn-visual-audit
description: "Pure-Blood blood-browser v0.1.12 DevTools Protocol multi-viewport layout, offline network airgap guard, and light/dark WCAG 2.1 AA contrast auditor."
license: MIT
---

# SSN Pure-Blood Headless CDP Visual, Airgap & WCAG Auditor

Capture multi-viewport PNG screenshots (`1440x900` desktop and `390x844` mobile), enforce zero external network requests, audit rendered DOM structure and horizontal overflow, and verify light & dark WCAG 2.1 AA contrast using the pure-Blood loopback HTTP static server and `blood-browser v0.1.12` auditor in [`.agents/ssn/site/ui_verify.blood`](../../../.agents/ssn/site/ui_verify.blood).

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
4. **DOM & WCAG 2.1 AA (Light + Dark):**
   - Viewport meta tag, `<html lang>`, non-empty `<title>`, exactly one `<h1>`, exactly one `<main>`, labeled `<nav>` regions, strict heading order, image `alt`/`naturalWidth`/dimensions, valid in-page `#anchor` targets.
   - Zero horizontal overflow (`scrollWidth <= innerWidth`).
   - Settled computed contrast `>= 4.5:1` for body text and `>= 3.0:1` for large text in both default light and `[data-theme="dark"]` modes (temporarily disabling CSS transitions while sampling).
   - Mobile `390px`: input font size `>= 16px` (prevent iOS zoom) and tap target dimensions `>= 44x44px` (excluding inline prose links and `1x1` `.sr-only` skip links).
5. **Custom Browser Binary:** Set `BLOOD_BROWSER_BIN` to override `blood-browser v0.1.12` auto-detection (`~/.local/bin/blood-browser`, `~/.blood/bin/blood-browser`, `/usr/local/bin/blood-browser`).
