# Architecture Decision Records (`docs/DECISIONS.md`)

## ADR-001: Static Astro + React 19 Islands over Pure SPA

- **Date:** 2026-12-16 (updated 2026-12-17 to Astro 7)
- **Status:** Accepted
- **Context:** Client websites built from this template must support both container/reverse-proxy hosting and client self-hosting (shared webspace, static cloud, client Docker) while achieving strong SEO and fast LCP for rich visual assets.
- **Decision:** Use Astro 7 with `output: "static"` for HTML generation, Content Layer validation, and sitemap/image tooling, paired with React 19 islands (`client:visible` / `client:load`) only where interactive UI or layered showcases are needed.
- **Consequences:** `dist/` works on any static host without SPA rewrite workarounds; interactive widgets stay familiar to React 19 workflows.

## ADR-002: Tailwind CSS v4 Bound to Semantic `--site-*` Tokens

- **Date:** 2026-12-16
- **Status:** Accepted
- **Context:** Client websites require distinct visual identities per brand without drifting into arbitrary hex colors or inconsistent typography.
- **Decision:** Map semantic CSS custom properties (`--site-*` in `src/styles/tokens.css`, documented in `DESIGN.md`) into Tailwind v4 via `@theme inline`.
- **Consequences:** Rapid per-client layout authoring with strict single-source theming.

## ADR-003: Self-Hosted Fonts & Zero-Cookie Default (DSGVO)

- **Date:** 2026-12-16
- **Status:** Accepted
- **Context:** German client websites face legal risk when loading external Google Fonts CDNs or unconsented third-party scripts.
- **Decision:** Bundle fonts locally via `@fontsource/*` (or `public/fonts/*.woff2`) and ship `/impressum`, `/datenschutz`, and `/404` out of the box.
- **Consequences:** Zero external font requests and clean legal handover for every client project.

## ADR-004: Credit-Guarded Higgsfield / Nano Banana 3 Asset Pipeline

- **Date:** 2026-12-16
- **Status:** Accepted
- **Context:** Uncontrolled AI image/video generation wastes Higgsfield credits and produces inconsistent visuals.
- **Decision:** Require a completed shotlist in `docs/BRIEF.md`, explicit user approval before spending credits, low-res (`1K`/`2K`) verification before `4K`/`8K` upscale or video animation, and provenance logging in `assets/manifest.json`.
- **Consequences:** Predictable credit spend and reproducible single-object edits.
