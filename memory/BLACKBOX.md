# Engineering Blackbox (`memory/BLACKBOX.md`)

Append-only engineering log (newest entry first). Keep file `<= 650` lines; rotate older entries to `memory/archive/` when exceeded.

---

## [BB-001] 2026-12-29 — Initialize SolidStateNetwork Blueprint: Website

- **Stand-0 Governance Layer (SSN Blueprint v3, Zero-Dependency):** Integrated `init-project.mjs` (`--stack ts`, `--doctor`), `verify-governance.mjs`, active `.agents/hooks.json` guardrails (`.agents/hooks/ssn-*.mjs`), 11 `.agents/lib/ssn-*.mjs` modules, 11 `.agents/agents/ssn-*.md` subagents, 3 roles (`.agents/roles/{architect,founder,pentest}.md`), `.agents/stacks/typescript.md` (covering `**/*.astro`), 5 `.ai/01..05-*.md` placeholder shells, local zero-dependency `ssn-memory` stdio MCP (`.mcp.json`, `.vscode/mcp.json`, `.cursor/mcp.json`, `opencode.json`), `MIT` `LICENSE`, and `.npmrc` (`ignore-scripts=true`).
- **Skills & Tests (14 Bundled Skills):** Consolidated 9 core `ssn-*` skills (`ssn-dev`, `ssn-ship`, `ssn-security`, `ssn-design`, `ssn-ux`, `ssn-motion`, `ssn-visual-audit`, `ssn-canvas`, `ssn-docs`) with 5 hardened website domain skills (`site-kickoff`, `site-ui`, `site-copy-de`, `site-seo-cro`, `higgsfield-web-assets`; `site-kickoff` and `higgsfield-web-assets` set to `invocation: user`), backed by `tests/{governance-shield,memory-hooks,init-compiler,skills-suite}.test.mjs`.
- **Frontend Stack & Starter Contracts:** Preserved Astro 7 static build (`output: "static"`), React 19 islands, Tailwind CSS v4 (`--site-*` tokens in `src/styles/tokens.css` and `DESIGN.md`), self-hosted `@fontsource/inter` and `@fontsource/jetbrains-mono`, DSGVO starter routes (`/`, `/impressum`, `/datenschutz`, `/404`), primitives (`ConsentEmbed`, `ContactSection`, `FaqSection`, `MediaStage`), unprivileged Nginx `Dockerfile`, and Playwright (`1440px` + `390px`) + `axe-core` WCAG 2.1 AA QA. Added 12-section [`UX.md`](../UX.md) v1 contract covering the four starter routes and aligned `AGENTS.md` (`## 5. Dev profile`), `CLAUDE.md`, `GEMINI.md`, `README.md`, `docs/*`, `.github/*`, `.githooks/pre-commit`, and SHA-pinned GitHub Actions v7 CI.
