# Engineering Blackbox (`memory/BLACKBOX.md`)

Append-only engineering log (newest entry first). Keep file `<= 650` lines; rotate older entries to `memory/archive/` when exceeded.

---

## [BB-001] 2026-12-30 — Initialize SolidStateNetwork Blueprint: Website (Stand-0)

- **Workspace & Toolchain:** 100% Pure **Blood `v0.0.28`** (`anomalyco/blood`) workspace (`workspace.blood`, `blood-lint.json`, SHA-256-locked `package.lock`) with zero foreign languages, zero `.css` source files, zero shell runners, and zero data `.json` files.
- **Website Package (`src/`):** Routes `/`, `/impressum`, `/datenschutz`, and `/404` plus `sitemap.xml`, `robots.txt`, `favicon.svg`, and `/_blood/site.<hash>.css` generated via official `pkg/html`, typed CSS AST (`src/styles/{css_ast,tokens,site_styles}.blood`), typed data (`src/data/{site_data,faq_data}.blood`), 12 self-hosted Inter/JetBrains Mono `.woff2` fonts (`public/fonts/`), zero-JS 2-click DSGVO consent embed, `wasm32`-ready island (`src/island.blood`), and native Pure-Blood HTTP/1.1 production server (`site.server.main` + non-root `Dockerfile`).
- **Governance & Browser Engine (`.agents/ssn/`):** Consolidated Pure-Blood governance (`ssn.verify.main`), harness compiler & doctor (`ssn.init.main`), hooks (`ssn.hooks.*`), `bsqlite` stdio MCP (`ssn.mcp.main`), website CLIs (`ssn.site.*`), 15 bundled MIT skills (`ssn-blood`, `ssn-e2e`, `ssn-*`, `site-*`), 11 `ssn-*` subagents, 5 `.ai/01..05-*.md` shells, and loopback-airgapped **`blood-browser v0.1.12`** E2E + Light/Dark WCAG 2.1 AA auditing.
