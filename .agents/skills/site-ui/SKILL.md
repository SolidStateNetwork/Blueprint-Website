---
name: site-ui
description: Authoritative UI, design-token, anti-AI-slop layout, responsive mobile, and WCAG 2.1 AA accessibility rules for Blueprint: Website projects.
---

# Site UI, Visual Craft & Accessibility Rules (`site-ui`)

Load this skill before creating or editing `.astro`, `.tsx`, or `.css` layouts, sections, tokens, menus, forms, or motion. Rule precedence: `AGENTS.md` > `DESIGN.md` > `site-ui`.

## 1. Token-Driven Tailwind CSS v4 (`--site-*` & `.surface-invert`)

- Express all colors, surfaces, borders, status colors (`--site-success`, `--site-warning`, `--site-danger`), radii, focus rings, fluid display headings (`.text-fluid-hero`, `.text-fluid-section`), and font stacks through `--site-*` custom properties in `src/styles/tokens.css` mapped via `@theme inline`.
- For high-contrast dark hero or CTA bands (or full dark themes), apply `.surface-invert` or `data-theme="dark"` so every `bg-site-*`, `text-site-*`, and `border-site-*` utility resolves to its WCAG 2.1 AA-verified dark token automatically.
- Never scatter raw `#hex`, `rgb()`, or `oklch()` literals across `.astro` or `.tsx` components; promote reusable semantic values into `src/styles/tokens.css` and `DESIGN.md`.

## 2. Anti-AI-Slop Visual Discipline

- **Avoid Generic AI Visual Tells:** Do not default to purple/cyan neon gradients, decorative sparkle icons, emojis as section icons, gratuitous glassmorphism pills, or identical 3-column icon-card grids repeated across every section.
- **Intentional Section Rhythm:** Vary layout cadence across a page (e.g., asymmetric hero, concise proof/metrics band, editorial split or interactive showcase, clear conversion band) with generous whitespace and clear typographic hierarchy.
- **Zero Fabricated Proof:** Never invent fake metrics, star ratings, client logos, or testimonials. Use verified client facts from `docs/BRIEF.md` or explicit bracketed placeholders (`[...]`) caught by `npm run check:launch`.
- **Clean Code Hygiene:** Keep modules `< 500` lines, `0` TypeScript `any` types, and avoid decorative ASCII banner comments.

## 3. Static First, Built-In Primitives & React 19 Islands

- Keep static sections, legal pages, and navigation chrome in `.astro` components (`0 KB` client JS).
- Reuse the token-driven primitives in `src/components/` instead of reinventing ad-hoc markup:
  - `ConsentEmbed.astro`: Cookie-free 2-click DSGVO consent frame for third-party iframes (maps, booking widgets, videos). Never place raw external `<iframe src="...">` tags directly on a page.
  - `ContactSection.astro`: Accessible contact section with `Sie`/`Du` copy, one-click email copy fallback, and optional provider-neutral form submission via `SITE_CONFIG.formEndpoint`.
  - `FaqSection.astro`: Zero-JS `<details>`/`<summary>` FAQ accordion backed by Astro Content Layer (`src/content.config.ts` + `src/data/faq.json`) with automatic `FAQPage` Schema.org JSON-LD.
  - `MediaStage.astro`: CLS-safe wrapper for `astro:assets` images, multi-layer transparent cutouts, and looping videos with mandatory `prefers-reduced-motion` poster fallback.
- Use React 19 `.tsx` islands (`client:visible` preferred; `client:load` only above the fold) strictly where rich client state is required (calculators, configurators, filterable views, or interactive showcases).

## 4. DSGVO Self-Hosting, Responsive Mobile (`390px`) & WCAG 2.1 AA

- **Zero External CDNs:** Never load Google Fonts or third-party script/icon CDNs. Always provide explicit `width`, `height`, and meaningful `alt` text (`alt=""` for decorative elements) on media to prevent layout shift.
- **Contrast & Semantics:** Maintain `>= 4.5:1` contrast for body copy and `>= 3:1` for large text and interactive UI controls. Preserve semantic landmarks (`header`, `nav`, `main#main-content`, `footer`), skip-to-content link, a single `<h1>` per page, logical heading order (`h1` -> `h2` -> `h3`), explicit `<label>` bindings for inputs, and visible `:focus-visible` outlines.
- **Mobile Touch & Reflow:** Keep all interactive controls `>= 44x44px` (`min-h-11`), ensure the mobile navigation (`< 768px`) closes on anchor activation and `Escape`, and maintain `0px` horizontal overflow at `390px`.
- **Reduced Motion:** Honor `prefers-reduced-motion: reduce` for every CSS transition, keyframe, video background, and scroll-driven effect.

## 5. Mandatory Verification

Run `npm run verify:all` and `npm run ui:verify` (auto-discovering every built HTML route in `dist/` and verifying `1440px` desktop + `390px` `isMobile`/`hasTouch` screenshots, `0px` horizontal overflow, viewport meta, `0` external requests, internal link/asset integrity, image `alt`/dimension hygiene, `0` `pageerror` exceptions, and `0` light + dark `axe-core` WCAG 2.1 AA violations).
