# Project State (`memory/PROJECT_STATE.md`)

- **Repository:** `SolidStateNetwork/blueprint-website` (GitHub Template Repository, private)
- **Display Name:** Blueprint: Website
- **Stack:** Astro 5 (`output: "static"`), React 19 Islands, Tailwind CSS v4 (`@theme inline` over `--site-*`), TypeScript strict, self-hosted `@fontsource/inter` & `@fontsource/jetbrains-mono`
- **Asset Pipeline:** Higgsfield MCP (`https://mcp.higgsfield.ai/mcp`) / `@higgsfield/cli` + Nano Banana 3 (`assets/manifest.json`)
- **Delivery & QA:** PR-only workflow, `.githooks/pre-commit`, `verify-skills-lock.py`, `verify-lexicon-completeness.py`, Playwright (`1440px` + `390px` mobile emulation, `0px` horizontal overflow, viewport meta, zero `pageerror`) + `axe-core` WCAG 2.1 AA (`npm run ui:verify`), GitHub Actions CI
- **Hosting Targets:** Static `dist/` (shared hosting / Cloudflare Pages) and unprivileged Nginx `Dockerfile` (Traefik / client Docker)
- **Last Verified:** 2026-12-16 (`[BB-002]`)
