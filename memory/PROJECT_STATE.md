# Project State (`memory/PROJECT_STATE.md`)

- **Repository:** `SolidStateNetwork/blueprint-website` (GitHub Template Repository, private)
- **Display Name:** Blueprint: Website
- **Stack:** Astro 5 (`output: "static"`, typed Content Layer `src/content.config.ts`), React 19 Islands, Tailwind CSS v4 (`@theme inline` over `--site-*` incl. status tokens, fluid `clamp()` display typography, and `.surface-invert` / `[data-theme="dark"]` WCAG AA dark palette), TypeScript strict, self-hosted `@fontsource/inter` & `@fontsource/jetbrains-mono`, optional `DE`/`EN` `hreflang` hooks in `BaseLayout.astro`
- **Primitives (`src/components/`):** `ConsentEmbed.astro` (cookie-free 2-click DSGVO external iframe loader), `ContactSection.astro` (provider-neutral `formEndpoint` form + honeypot + `Sie`/`Du` copy + one-click email copy fallback), `FaqSection.astro` (zero-JS `<details>` FAQ accordion + `FAQPage` JSON-LD from `src/data/faq.json`), `MediaStage.astro` (`astro:assets` Picture, multi-layer Nano Banana 3 cutout stage, reduced-motion video poster fallback)
- **Asset Pipeline:** Higgsfield MCP (`https://mcp.higgsfield.ai/mcp`) / `@higgsfield/cli` + Nano Banana 3 (`assets/manifest.json` schema, file-existence, and credit-sum enforced by `verify-lexicon-completeness.mjs`)
- **Skills (`skills-lock.json` Merkle SHA-256):** `site-kickoff`, `site-ui`, `site-copy-de`, `higgsfield-web-assets`
- **Delivery & QA:** Pure Node.js (`>= 22.12`) cross-platform gates, PR-only workflow, `.githooks/pre-commit` + `.agents/environment.json`, `kickoff.mjs`, `verify-skills-lock.mjs`, `verify-lexicon-completeness.mjs`, opt-in `check-launch.mjs`, Playwright (`1440px` + `390px` mobile emulation, auto-route-discovery from `dist/`, `0px` horizontal overflow, viewport meta, zero external requests, internal link/asset/image checks, zero `pageerror`) + `axe-core` WCAG 2.1 AA (`npm run ui:verify`), GitHub Actions CI
- **Hosting Targets:** Static `dist/` with full header/cache parity across shared hosting (`.htaccess` in `docs/HANDOVER.md`), static cloud (`public/_headers`), and unprivileged Nginx `Dockerfile`
- **Last Verified:** 2026-12-17 (`[BB-006]`)
