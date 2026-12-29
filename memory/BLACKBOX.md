# Engineering Blackbox (`memory/BLACKBOX.md`)

Append-only engineering log (newest entry first). Keep file `<= 650` lines; rotate older entries to `memory/archive/` when exceeded.

---

## [BB-001] 2026-12-29 — Initialize SolidStateNetwork Blueprint: Website (Stand-0)

- **Workspace & Toolchain:** Pure **Blood `v0.0.26`** (`anomalyco/blood`) workspace declared in [`workspace.blood`](../workspace.blood) with 11 SHA-256-verified dependencies in [`package.lock`](../package.lock) and unified POSIX runner [`./ssn`](../ssn).
- **Static Website Engine (`src/`):** Routes `/`, `/impressum`, `/datenschutz`, and `/404.html` plus `sitemap.xml`, `robots.txt`, and `_headers` generated via official `pkg/html` (`caps: []`), `std.json`, native `--site-*` CSS tokens (`src/styles/tokens.css`, `src/styles/site.css` -> `/_blood/site.<sha256-8>.css`), and 12 self-hosted Inter/JetBrains Mono `.woff2` fonts (`public/fonts/` + `OFL.txt`).
- **Governance, Tooling, MCP & CDP (`tools/`):** Pure-Blood `ssn_core` (parsers, shield hygiene, lexicon/tokens, seam/deps/CI auditor, UX validator, harness compiler), `ssn_cli` (verify, init/doctor/clean, kickoff, check-launch, hooks, dev utilities), `ssn_mcp` (`ssn-memory` stdio MCP via `pkg/mcp` + `bsqlite`), and `ssn_audit` (loopback HTTP static server + RFC 6455 WS Headless Chrome CDP auditor for `1440px`/`390px` light+dark WCAG 2.1 AA).
- **Skills, Subagents & Delivery Baseline:** 15 bundled skills (including `blood-lang`), 11 `ssn-*` subagents, 3 roles (`.agents/roles/{architect,founder,pentest}.md`), `.agents/stacks/blood.md`, 5 `.ai/01..05-*.md` placeholder shells, `UX.md` v1, `DESIGN.md`, unprivileged Nginx `Dockerfile`, `.githooks/pre-commit`, active `.agents/hooks.json`, and 40-hex SHA-pinned GitHub Actions CI (`actions/cache` v5 on Node 24).
