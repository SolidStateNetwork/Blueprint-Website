---
name: site-ui
description: "Authoritative UI, design-token, anti-AI-slop layout, responsive mobile, and WCAG 2.1 AA accessibility rules for Blueprint: Website projects."
license: MIT
---

# Site UI, Visual Craft & Accessibility Rules (`site-ui`)

Load this skill before creating or editing `src/pages/*.blood`, `src/components/*.blood`, or `src/styles/*.css` layouts, sections, tokens, menus, forms, or motion. Rule precedence: `AGENTS.md` > `DESIGN.md` > `site-ui`.

## 1. 3-Stage UI Reuse, Pattern Lookup & Theme Normalization Gate

1. **Stage 1 — Local Inventory First (Mandatory):**
   - Inspect `src/components/` (`base_layout.blood`, `consent_embed.blood`, `contact_section.blood`, `faq_section.blood`, `media_stage.blood`) and `src/styles/{tokens,site}.css` before creating a new UI file.
   - Reuse or extend existing pure-Blood `pkg/html` primitives instead of duplicating markup.
2. **Stage 2 — Design-Dial-Coupled Pattern Choice:**
   - Couple interaction choices strictly to the `DESIGN.md` Design Dial (`ENERGY` and `MOTION`, `1..5`).
   - Prefer native HTML/CSS mechanics (`<details>`, CSS Grid, `scroll-snap`, calm opacity/color transitions) over heavy client JavaScript.
3. **Stage 3 — Strict Theme Normalization (`--site-*` & `./ssn verify-tokens`):**
   - Express every surface, text, border, accent, backdrop (`--site-overlay`), status color (`--site-success`, `--site-warning`, `--site-danger`), radius, and fluid heading (`--site-text-hero`, `--site-text-section`) through `--site-*` tokens defined in `src/styles/tokens.css`.
   - `./ssn verify-tokens` blocks raw `#hex`, `rgb()`, `hsl()`, and `oklch()` literals outside `src/styles/tokens.css`.
   - Keep inline UI SVGs bound to `currentColor` or `var(--site-*)`.

## 2. Anti-AI-Slop Visual Discipline

- Avoid purple/cyan neon gradients, decorative sparkle icons, emojis as section icons, and gratuitous glassmorphism pills.
- Vary layout cadence across sections with generous whitespace and clear typographic hierarchy.
- Never invent fake metrics, star ratings, client logos, or testimonials. Use verified client facts from `docs/BRIEF.md` or bracketed placeholders caught by `./ssn check-launch`.
- Keep every `.blood` module `<= 300` lines and avoid decorative ASCII banners.

## 3. Static-First Pure-Blood Primitives (`src/components/`)

- `base_layout.blood`: Shared header, skip link, mobile `<details>` menu with `Escape` handling, `<main id="main-content">`, footer, SEO meta, and JSON-LD `@graph`.
- `consent_embed.blood`: Cookie-free 2-click DSGVO consent frame for third-party iframes. Never emit raw external `<iframe src="...">` tags directly.
- `contact_section.blood`: Accessible contact section with `Sie`/`Du` copy, one-click email copy fallback, and optional provider-neutral form submission via `form_endpoint`.
- `faq_section.blood`: Zero-JS `<details>`/`<summary>` FAQ accordion backed by `src/data/faq.json` with automatic `FAQPage` Schema.org JSON-LD.
- `media_stage.blood`: CLS-safe wrapper for images, multi-layer transparent cutouts, and looping videos with mandatory `prefers-reduced-motion` poster fallback.

## 4. DSGVO Self-Hosting, Responsive Mobile (`390px`) & WCAG 2.1 AA

- **Zero External CDNs:** Self-host `.woff2` fonts in `public/fonts/`. Provide explicit `width`, `height`, and meaningful `alt` text (`alt=""` for decorative elements).
- **Contrast & Semantics:** Maintain `>= 4.5:1` body contrast and `>= 3:1` large text / UI contrast in both light and `[data-theme="dark"]` modes. Preserve landmarks (`header`, labeled `nav`, `main#main-content`, `footer`), skip link, single `<h1>`, and strict heading order.
- **Mobile Touch & Reflow:** Minimum `44x44px` tap targets (`min-height: 2.75rem`), `>= 16px` input font size (prevent iOS zoom), `overflow-wrap: break-word` for German compounds, and `0px` horizontal overflow at `390px`.
- **Reduced Motion:** Honor `prefers-reduced-motion: reduce` across CSS transitions and video stages.

## 5. Mandatory Verification

Run `./ssn verify-all` (including `./ssn verify-tokens`) and `./ssn ui-verify` (`1440px` + `390px`, light + dark WCAG 2.1 AA, `0` external requests, `0` broken assets, `0` JS errors).
