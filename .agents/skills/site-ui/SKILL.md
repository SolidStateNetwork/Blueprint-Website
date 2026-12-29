---
name: site-ui
description: "Authoritative UI, design-token, anti-AI-slop layout, responsive mobile, and WCAG 2.1 AA accessibility rules for Blueprint: Website projects."
license: MIT
---

# Site UI, Visual Craft & Accessibility Rules (`site-ui`)

Load this skill before creating or editing `.astro`, `.tsx`, or `.css` layouts, sections, tokens, menus, forms, or motion. Rule precedence: `AGENTS.md` > `DESIGN.md` > `site-ui`.

## 1. 3-Stage UI Reuse, Pattern Lookup & Theme Normalization Gate

Apply these three stages sequentially before writing any new section or component:

1. **Stage 1 — Local Inventory First (Mandatory):**
   - Inspect `src/components/` (`ConsentEmbed.astro`, `ContactSection.astro`, `FaqSection.astro`, `MediaStage.astro`) and `src/styles/tokens.css` before creating a new UI file.
   - Reuse or extend existing primitives via props/slots instead of duplicating markup.
2. **Stage 2 — Design-Dial-Coupled Scoped Pattern Lookup (New Interactive Sections Only):**
   - Never look up external patterns for standard atoms (buttons, badges, inputs, prose blocks, simple cards).
   - Couple interaction choices strictly to the `DESIGN.md` Design Dial (`ENERGY` and `MOTION`, `1..5`) so every client brand retains an authentic visual voice:
     - **`MOTION 1-2` (restrained editorial, B2B industrial, crafts, legal/medical):** Default to zero-JS `.astro` layouts, native `<details>`, CSS Grid/scroll-snap, or calm state transitions (`Motion Primitives` mechanics, real UX flows from `Mobbin`). Do not inject SaaS-heavy terminal frames, signal beams, or scroll-hijacking stages.
     - **`MOTION 3-5` (product launches, technical platforms, interactive showcases):** Adapt **at most 1 signature interaction per section** (structural mechanics only) from curated references: `Motion Primitives` (tabs, comparisons, calm transitions), `Magic UI` (signal/data flows, lenses), `Aceternity UI` / `Skiper UI` / `21st.dev` (scroll stages), or `Mobbin` (proven product flows). Prefer native React 19 + CSS transitions over adding extra npm wrapper packages.
3. **Stage 3 — Strict Theme Normalization (`--site-*` & `npm run verify:tokens`):**
   - Strip 100% of foreign colors, neon glows, arbitrary shadows, and hardcoded radii. Express every surface, text, border, accent, backdrop (`bg-site-overlay`), status color (`--site-success`, `--site-warning`, `--site-danger`), radius, and fluid display heading (`.text-fluid-hero`, `.text-fluid-section`) through `--site-*` tokens in `src/styles/tokens.css` (`@theme inline`).
   - Use `.surface-invert` or `data-theme="dark"` for high-contrast dark sections so `bg-site-*`, `text-site-*`, and `border-site-*` resolve to WCAG 2.1 AA-verified dark tokens automatically.
   - `npm run verify:tokens` rejects default Tailwind color utilities (`slate-*`..`rose-*`, `white`, `black`) and raw `#hex`, `rgb()`, `hsl()`, or `oklch()` literals in `src/**/*.{astro,tsx,ts}` and non-token `.css` files (`transparent`, `current`, and `inherit` remain allowed).
   - Use `currentColor` or `var(--site-*)` inside inline UI SVGs (keep multi-color brand/partner SVGs as standalone files in `src/assets/` or `public/`). In Canvas/WebGL islands, read token colors at runtime via `getComputedStyle(el).getPropertyValue("--site-*")`.

## 2. Anti-AI-Slop Visual Discipline

- **Avoid Generic AI Visual Tells:** Do not default to purple/cyan neon gradients, decorative sparkle icons, emojis as section icons, gratuitous glassmorphism pills, or identical 3-column icon-card grids repeated across every section.
- **Intentional Section Rhythm:** Vary layout cadence across a page (e.g., asymmetric hero, concise proof/metrics band, editorial split or interactive showcase, clear conversion band) with generous whitespace and clear typographic hierarchy.
- **Zero Fabricated Proof:** Never invent fake metrics, star ratings, client logos, or testimonials. Use verified client facts from `docs/BRIEF.md` or explicit bracketed placeholders (`[...]`) caught by `npm run check:launch`.
- **Clean Code Hygiene:** Keep modules `< 500` lines, `0` TypeScript `any` types, and avoid decorative ASCII banner comments.

## 3. Static First, Built-In Primitives & Code-Split React 19 Islands

- Keep static sections, legal pages, and navigation chrome in `.astro` components (`0 KB` client JS).
- Built-in token-driven primitives in `src/components/`:
  - `ConsentEmbed.astro`: Cookie-free 2-click DSGVO consent frame for third-party iframes (maps, booking widgets, videos). Never place raw external `<iframe src="...">` tags directly on a page.
  - `ContactSection.astro`: Accessible contact section with `Sie`/`Du` copy, one-click email copy fallback, and optional provider-neutral form submission via `SITE_CONFIG.formEndpoint`.
  - `FaqSection.astro`: Zero-JS `<details>`/`<summary>` FAQ accordion backed by Astro Content Layer (`src/content.config.ts` + `src/data/faq.json`) with automatic `FAQPage` Schema.org JSON-LD.
  - `MediaStage.astro`: CLS-safe wrapper for `astro:assets` images, multi-layer transparent cutouts, and looping videos with mandatory `prefers-reduced-motion` poster fallback.
- Use React 19 `.tsx` islands (`client:visible` preferred; `client:load` only above the fold) strictly where rich client state is required (calculators, configurators, filterable views, or interactive showcases).
- **Heavy Island & 3D/WebGL Lazy-Loading:** Never statically top-level import heavy client libraries (`> 50 KB` gzipped, e.g., `three`/WebGL, shaders, complex charting engines) when they are not rendered in the initial default tab/state. Wrap heavy sub-views in `React.lazy(() => import("./..."))` inside `<Suspense>` with a fixed `aspect-ratio` skeleton (`0` CLS), and always provide a clean static/2D fallback when `prefers-reduced-motion: reduce` is active or WebGL context creation is unavailable (preventing headless CI `pageerror` failures).

## 4. DSGVO Self-Hosting, Responsive Mobile (`390px`) & WCAG 2.1 AA

- **Zero External CDNs:** Never load Google Fonts or third-party script/icon CDNs. Always provide explicit `width`, `height`, and meaningful `alt` text (`alt=""` for decorative elements) on media to prevent layout shift.
- **Contrast & Semantics:** Maintain `>= 4.5:1` contrast for body copy and `>= 3:1` for large text and interactive UI controls. Preserve semantic landmarks (`header`, `nav`, `main#main-content`, `footer`), skip-to-content link, a single `<h1>` per page, logical heading order (`h1` -> `h2` -> `h3`), explicit `<label>` bindings for inputs, and visible `:focus-visible` outlines.
- **Mobile Touch & Reflow:** Keep all interactive controls `>= 44x44px` (`min-h-11`), ensure the mobile navigation (`< 768px`) closes on anchor activation and `Escape`, and maintain `0px` horizontal overflow at `390px`.
- **German Compound-Word & Copy-Length Resilience:** Account for `20-35%` longer German strings and compound nouns without fixed pixel heights on cards or CTAs; apply `hyphens-auto` (with `<html lang="de">`) or `break-words` on narrow mobile headings so `390px` viewports keep `0px` horizontal overflow.
- **Numeric Alignment & Anchor Clearance:** Apply `tabular-nums` on KPIs, timelines, pricing, and phone/date tables, and add `scroll-mt-20` (or header-matched scroll margin) on `<section id="...">` anchor targets.
- **Touch Separation & Forgiving Form UX:** Keep `>= 8px` (`gap-2`+) spacing between `>= 44x44px` touch targets, return focus to the trigger when closing overlays on `Escape`, preserve user input on validation or submission errors, use `autocomplete` with matching `inputmode` (`email`, `tel`), and bind status feedback via `--site-danger` / `--site-success` with `aria-describedby` or `role="status"`.
- **Reduced Motion:** Honor `prefers-reduced-motion: reduce` for every CSS transition, keyframe, video background, WebGL canvas, and scroll-driven effect.

## 5. Mandatory Verification

Run `npm run verify:all` (including `npm run verify:tokens`) and `npm run ui:verify` (auto-discovering every built HTML route in `dist/`, scrolling to hydrate lazy images and `client:visible` islands, and verifying `1440px` desktop + `390px` `isMobile`/`hasTouch` screenshots, `0px` horizontal overflow, viewport meta, `0` external requests, internal link/asset integrity, image `alt`/dimension hygiene, `0` `pageerror` exceptions, and `0` light + dark `axe-core` WCAG 2.1 AA violations).
