# Project State (`memory/PROJECT_STATE.md`)

- **Repository:** `SolidStateNetwork/blueprint-website` (GitHub Template Repository, private)
- **Display Name:** Blueprint: Website
- **Stack:** Astro 5 (`output: "static"`), React 19 Islands, Tailwind CSS v4 (`@theme inline` over `--site-*`), TypeScript strict, self-hosted `@fontsource/inter` & `@fontsource/jetbrains-mono`
- **Asset Pipeline:** Higgsfield MCP (`https://mcp.higgsfield.ai/mcp`) / `@higgsfield/cli` + Nano Banana 3 (`assets/manifest.json`)
- **Skills (`skills-lock.json` Merkle SHA-256):** `site-kickoff`, `site-ui`, `site-copy-de`, `higgsfield-web-assets`
- **Delivery & QA:** Pure Node.js (`>= 22.12`) cross-platform gates, PR-only workflow, `.githooks/pre-commit` + `.agents/environment.json`, `verify-skills-lock.mjs`, `verify-lexicon-completeness.mjs`, opt-in `check-launch.mjs`, Playwright (`1440px` + `390px` mobile emulation, `0px` horizontal overflow, viewport meta, zero `pageerror`) + `axe-core` WCAG 2.1 AA (`npm run ui:verify`), GitHub Actions CI
- **Hosting Targets:** Static `dist/` (shared hosting / static cloud) and unprivileged Nginx `Dockerfile` with `.dockerignore` and proxy-safe relative redirects
- **Last Verified:** 2026-12-17 (`[BB-003]`)
