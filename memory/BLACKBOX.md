# Engineering Blackbox (`memory/BLACKBOX.md`)

Append-only engineering log (newest entry first). Keep file `<= 650` lines; rotate older entries to `memory/archive/` when exceeded.

---

## [BB-009] 2026-12-18 — Sitemap `noindex` Filter, Header `ctaHref`, Recursive `Sie`/`Du` Launch Guard & Cross-Host CSP/Font Caching

- **SEO, OpenGraph & Header CTA Routing (`astro.config.mjs`, `src/layouts/BaseLayout.astro`, `src/config/site.ts`, `src/pages/index.astro`):** Filtered `noindex` legal/error routes (`/impressum`, `/datenschutz`, `/imprint`, `/privacy`, `/404`) out of `@astrojs/sitemap` (`dist/sitemap-0.xml`) to prevent Google Search Console `noindex`-in-sitemap errors, switched `noindex` meta directive to `noindex, follow`, added `og:site_name` + `og:locale`, and added `SITE_CONFIG.ctaHref` (`"/#kontakt"` default) so desktop/mobile header CTAs route to `ContactSection` instead of forcing raw `mailto:`.
- **Recursive Pre-Launch Scanner, `Sie`/`Du` Guard & Kickoff FAQ Sync (`scripts/check-launch.mjs`, `scripts/kickoff.mjs`):** Upgraded `check-launch.mjs` to scan all `src/**/*` files recursively (including starter `#ueber-uns` and service placeholders), audit German `Sie`/`Du` pronoun consistency across pages, `faq.json`, and built `dist/**/*.html` (excluding statutory legal pages and `/en/`), and updated `kickoff.mjs` to align `src/data/faq.json` with `--register Sie|Du`.
- **All-Route Dark WCAG Audit & Cross-Host CSP/Font Cache Parity (`scripts/ui-verify.mjs`, `docker/nginx.conf`, `public/_headers`, `docs/HANDOVER.md`):** Extended `[data-theme="dark"]` `axe-core` WCAG 2.1 AA verification to every discovered route (not only `/`) and synchronized an Astro-safe baseline `Content-Security-Policy` (`base-uri 'self'; object-src 'none'; frame-ancestors 'self'`) plus 1-year immutable `/fonts/*` caching across Nginx, Cloudflare/Netlify `_headers`, and Apache `.htaccess`.

## [BB-008] 2026-12-18 — 3-Stage UI/Theme Gate, Lazy-Media QA Scroll & Nginx Header/Gzip Hardening

- **3-Stage UI Reuse, Pattern Lookup & Theme Normalization Gate (`AGENTS.md`, `DESIGN.md`, `src/styles/tokens.css`, `.agents/skills/site-ui/SKILL.md`, `.agents/scripts/verify-theme-tokens.mjs`):** Formalized the Design-Dial-coupled 3-stage UI workflow (`Stage 1` Local Inventory First -> `Stage 2` Scoped Pattern Lookup capped at `<= 1` signature interaction per interactive section -> `Stage 3` Strict `--site-*` Theme Normalization) plus `React.lazy()` + `<Suspense>` + reduced-motion/WebGL fallback rules for heavy (`> 50 KB` gzipped) islands. Added `--site-overlay` (`bg-site-overlay`) and automated `npm run verify:tokens` (`verify:all`) to reject default Tailwind color palettes (`slate-*`..`rose-*`, `white`, `black`) and raw `#hex`/`rgb()`/`hsl()`/`oklch()` literals outside `src/styles/tokens.css`.
- **Lazy-Image & Island Scroll Hydration + Contact Selector Hardening (`scripts/ui-verify.mjs`, `scripts/static-dist-server.mjs`, `src/components/ContactSection.astro`):** Extracted static `dist/` server helpers into `scripts/static-dist-server.mjs` (keeping all scripts `< 300` lines) and added a deterministic instant-scroll + `img.decode()` settle pass in `scripts/ui-verify.mjs` so below-the-fold `loading="lazy"` images and `client:visible` React 19 islands load before screenshots, DOM image checks, and `axe-core` audits. Hardened the clipboard status lookup in `ContactSection.astro` via `[data-contact-card]`.
- **Nginx Security Header Inheritance & Gzip Compression (`docker/nginx.conf`):** Enabled `gzip` compression for text/CSS/JS/JSON-LD/XML/SVG responses, switched `/healthz` from `add_header Content-Type` to `default_type text/plain`, and repeated baseline security headers inside `location /_astro/` so `add_header Cache-Control` no longer strips `X-Content-Type-Options: nosniff` and sibling headers on hashed assets.

## [BB-007] 2026-12-17 — Astro 7 Security Upgrade, Node 24 LTS CI & Final Polish

- **Security & Stack Modernization (`package.json`, `Dockerfile`, `.nvmrc`, `.github/workflows/ci.yml`):** Upgraded from Astro 5 (`5.x` CVEs incl. `GHSA-26w7-cxv4-gfx2`) to Astro 7 (`^7.5.2`), `@astrojs/react@^7.1.10`, `@astrojs/sitemap@^3.7.8`, `@astrojs/check@^0.9.12`, `@tailwindcss/vite@^4.3.5`, and `prettier-plugin-astro@^1.1.2` with `css-select`/`css-what` overrides (`0` vulnerabilities in `npm audit`), added `verify:audit` (`npm audit --audit-level=high`) to `verify:all`, and upgraded `.nvmrc`, `Dockerfile`, and GitHub Actions (`actions/*@v7`) to Node 24 LTS.
- **Dark-Palette Contrast Gate, Favicon Sync & Print Styles (`scripts/ui-verify.mjs`, `scripts/kickoff.mjs`, `scripts/check-launch.mjs`, `src/styles/tokens.css`):** Added automatic `[data-theme="dark"]` `axe-core` WCAG 2.1 AA verification in `ui-verify.mjs`, monogram `public/favicon.svg` generation in `kickoff.mjs` (plus default-favicon detection in `check-launch.mjs`), and `@media print` cleanup rules in `tokens.css`.
- **Multi-Editor & PR Governance (`.github/copilot-instructions.md`, `.github/pull_request_template.md`):** Added GitHub Copilot governance pointer and PR verification checklist, enforced via `verify-lexicon-completeness.mjs`.

## [BB-006] 2026-12-17 — Stage 3 Fluid Tokens, Dark/Invert Palette, Content Layer & Bilingual Hooks

- **Expanded Token Contract (`src/styles/tokens.css`, `DESIGN.md`):** Added `--site-warning` status token, fluid display typography tokens (`.text-fluid-hero`, `.text-fluid-section` via `clamp()`), and a contrast-verified `.surface-invert` / `[data-theme="dark"]` token palette (`>= 4.5:1` WCAG 2.1 AA across all surface/ink/accent pairs).
- **Astro 5 Content Layer & FAQ Primitive (`src/content.config.ts`, `src/data/faq.json`, `src/components/FaqSection.astro`):** Added a Zod-validated `faq` Content Collection and zero-JS accessible `<details>`/`<summary>` `FaqSection.astro` component emitting `FAQPage` Schema.org JSON-LD, protected against unreplaced starter answers via `scripts/check-launch.mjs`.
- **Optional Bilingual (`DE`/`EN`) SEO Hooks (`src/layouts/BaseLayout.astro`):** Added per-page `locale` (`<html lang>` + JSON-LD `inLanguage`) and `alternates` (`<link rel="alternate" hreflang="...">`) support for clean multi-language static builds.

## [BB-005] 2026-12-17 — Stage 2 DSGVO Primitives, Contact Module & Manifest Provenance Gate

- **Cookie-Free 2-Click Consent Embed (`src/components/ConsentEmbed.astro`):** Added a zero-preload external iframe wrapper (maps, booking widgets, videos) with `Sie`/`Du`-aware DSGVO notice and explicit click activation so third-party embeds require zero cookie banners and trigger zero external requests on initial page load.
- **Provider-Neutral Contact Module (`src/components/ContactSection.astro`):** Added an accessible contact section wired into `src/pages/index.astro` (`#kontakt`) and `SITE_CONFIG` (`formEndpoint?: string`), combining direct contact + one-click clipboard copy fallback with an optional honeypot-protected form (`Sie`/`Du` copy, semantic `--site-success` / `--site-danger` status tokens in `src/styles/tokens.css` & `DESIGN.md`).
- **Higgsfield Media Stage & Manifest Provenance Audit (`src/components/MediaStage.astro`, `.agents/scripts/verify-lexicon-completeness.mjs`):** Added a CLS-safe media primitive supporting `astro:assets` `<Picture />`, stacked transparent Nano Banana 3 cutout layers, and `prefers-reduced-motion` video poster fallbacks, paired with strict `assets/manifest.json` schema, `outputPath` file-existence, and `totalCreditsSpent` sum validation.

## [BB-004] 2026-12-17 — Stage 1 QA Firewall, One-Command Kickoff & Hosting Parity

- **Auto-Discovery & Runtime DSGVO Firewall (`scripts/ui-verify.mjs`):** Upgraded `ui-verify.mjs` to auto-discover all built `.html` routes in `dist/`, block any external HTTP(S) request outside `127.0.0.1`, verify internal links/anchors and local subresource status codes, and enforce `alt` attributes + explicit dimensions on `<img>` elements.
- **One-Command Project Initializer (`scripts/kickoff.mjs`):** Added zero-dependency `npm run kickoff` (`--name`, `--domain`, `--register`, `--email`, `--slug`, `--mark`, `--dry-run`) to synchronize brand metadata across `package.json`, `astro.config.mjs`, `public/robots.txt`, `assets/manifest.json`, `src/config/site.ts`, and `docs/BRIEF.md`, configure local `.githooks`, and reset `memory/*` to `[BB-001]` for newly cloned projects.
- **Cross-Host Security & Cache Parity:** Added `public/_headers` for static cloud hosts (Cloudflare Pages / Netlify), blocked HTTP exposure of `/_headers` and dotfiles in `docker/nginx.conf`, and added a ready-to-use Apache 2.4 `.htaccess` template for shared hosting in `docs/HANDOVER.md`.

## [BB-003] 2026-12-17 — Pure-Node Governance, Device-Agnostic Hygiene & Skill Hardening

- **Pure Node.js Verification:** Replaced Python-dependent `.agents/scripts/*.py` verifiers with zero-dependency Node.js `.mjs` scripts (`verify-skills-lock.mjs` with directory-wide Merkle SHA-256 hashing + `24 KB`/frontmatter checks, `verify-lexicon-completeness.mjs` with LF, budget, DSGVO, secret, and workstation-path checks) and removed Python setup from `.github/workflows/ci.yml`. Added opt-in `scripts/check-launch.mjs` (`npm run check:launch`) to detect unreplaced `[...]` and `example.com` placeholders prior to client go-live.
- **Device-Agnostic Hygiene & Web Polish:** Removed device-specific notes from `docs/ENVIRONMENTS.md`; added `.dockerignore`, `.editorconfig`, `.nvmrc`, and `.agents/environment.json`; hardened `docker/nginx.conf` (`server_tokens off`, `absolute_redirect off`, `charset utf-8`); added optional `ogImage` + generic Schema.org JSON-LD (`Organization` + `WebSite`) and mobile `<details>` anchor/Escape auto-close in `src/layouts/BaseLayout.astro`; enforced `min-h-11` (`44px`) touch target on `src/pages/404.astro`.
- **Self-Contained Template Skills:** Deepened `site-ui`, `site-copy-de`, and `higgsfield-web-assets` with anti-AI-slop, mobile/WCAG, and Astro LCP rules, and added `site-kickoff` to guide custom brand onboarding on newly cloned repositories.

## [BB-002] 2026-12-16 — Template Cleanup & Mobile Support/QA Hardening

- **Scope:** Removed template meta-demo clutter (`LayerShowcase.tsx`, template meta-copy in `index.astro`, unused `test:e2e` script) and upgraded mobile support and verification.
- **Mobile Support:** Added a zero-JS accessible `<details>`/`<summary>` mobile navigation menu (`< 768px`) in `src/layouts/BaseLayout.astro`, centralized `navigation` items in `src/config/site.ts`, and standardized `44px` (`min-h-11`) touch targets.
- **Mobile Verification:** Upgraded `scripts/ui-verify.mjs` to emulate `isMobile: true` / `hasTouch: true` at `390px`, check `0px` horizontal overflow, verify `width=device-width` viewport meta and zero `pageerror` exceptions, and include `/404` in default verified routes. Updated `.agents/skills/site-ui/SKILL.md` and `skills-lock.json`.

## [BB-001] 2026-12-16 — Initial Blueprint: Website Template Foundation

- **Scope:** Initialized `SolidStateNetwork/blueprint-website` as a private GitHub template repository modeled on SolidStateNetwork governance standards.
- **Architecture:** Established Astro 5 static output + React 19 islands + Tailwind v4 bound to `--site-*` tokens (`DESIGN.md`, `src/styles/tokens.css`), self-hosted Fontsource fonts, German legal starter routes (`/impressum`, `/datenschutz`, `/404`), and unprivileged Nginx `Dockerfile` + `docs/HANDOVER.md`.
- **Higgsfield Pipeline:** Added credit-guarded Nano Banana 3 workflow in `AGENTS.md`, `.agents/skills/higgsfield-web-assets/SKILL.md`, `docs/BRIEF.md`, and `assets/manifest.json`.
- **Governance & QA:** Added `.githooks/pre-commit` secret shield, `skills-lock.json` SHA-256 verification, `verify-lexicon-completeness.py`, Playwright `1440px`/`390px` + `axe-core` WCAG 2.1 AA runner (`scripts/ui-verify.mjs`), and GitHub Actions CI.
