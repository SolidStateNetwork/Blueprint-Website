# Project State (`memory/PROJECT_STATE.md`)

- **Repository:** `SolidStateNetwork/Blueprint-Website` (GitHub Template Repository)
- **Display Name:** Blueprint: Website
- **Stack:** 100% Blood `v0.0.26` (`anomalyco/blood`, SHA-256 locked in `package.lock`), official `pkg/html` (`caps: []`), `std.json`, native `--site-*` CSS tokens (`src/styles/tokens.css` + `src/styles/site.css`, SHA-256 hashed output `/_blood/site.<sha256-8>.css`), self-hosted Inter & JetBrains Mono `.woff2` fonts (`public/fonts/`), zero Python/Rust/Go/TS/Node/Astro/React/Tailwind dependencies
- **Workspace Members (`workspace.blood`):**
  - `src` (`site`, `site.main`) — static HTML generator emitting `/`, `/impressum`, `/datenschutz`, `/404.html`, `sitemap.xml`, `robots.txt`, `_headers`, `/_blood/site.*.css`, and `/fonts/*.woff2`
  - `tools/ssn_core` (`ssn_core`) — pure governance library (parsers, shield hygiene, lexicon/tokens, seam/deps/CI auditor, UX validator, harness compiler)
  - `tools/ssn_cli` (`ssn_cli`) — CLI for verify, init/doctor/clean, kickoff, check-launch, hooks, and dev utilities
  - `tools/ssn_mcp` (`ssn_mcp`) — local pure-Blood `ssn-memory` stdio MCP server (`pkg/mcp` + `pkg/sql.sqlite` / `bsqlite`)
  - `tools/ssn_audit` (`ssn_audit`) — loopback HTTP static server + RFC 6455 WS Headless Chrome CDP auditor (`./ssn ui-verify`, `./ssn visual-audit`)
- **Primitives (`src/components/`):** `consent_embed.blood` (cookie-free 2-click DSGVO external iframe loader), `contact_section.blood` (provider-neutral `form_endpoint` + honeypot + `Sie`/`Du` copy + one-click email copy fallback), `faq_section.blood` (zero-JS `<details>` FAQ accordion + `FAQPage` JSON-LD from `src/data/faq.json`), `media_stage.blood` (single image, multi-layer Nano Banana 3 cutout stage, reduced-motion video poster fallback)
- **Asset Pipeline:** Higgsfield MCP (`https://mcp.higgsfield.ai/mcp`) / CLI + Nano Banana 3 (`assets/manifest.json` schema, file-existence, and credit-sum enforced by `./ssn verify-lexicon`)
- **Governance Layer:** Unified POSIX runner `./ssn`, multi-harness compiler (`./ssn init --stack blood` / `./ssn doctor` with `.agents/stacks/blood.md`), `./ssn verify-governance`, active `.agents/hooks.json` guardrails (`./ssn hook`), 3 roles (`.agents/roles/{architect,founder,pentest}.md`), 11 `ssn-*` subagents (`.agents/agents/`), 5 placeholder `.ai/01..05-*.md` shells, `UX.md` v1 (12-section contract validated via `./ssn validate-ux UX.md --strict`), and `DESIGN.md`
- **Bundled Skills (15 Canonical Skills):** `blood-lang` + 9 core (`ssn-dev`, `ssn-ship`, `ssn-security`, `ssn-design`, `ssn-ux`, `ssn-motion`, `ssn-visual-audit`, `ssn-canvas`, `ssn-docs`) + 5 website domain (`site-kickoff`, `site-ui`, `site-copy-de`, `site-seo-cro`, `higgsfield-web-assets`; `site-kickoff` & `higgsfield-web-assets` locked to `invocation: user`)
- **Hosting Targets:** Static `dist/` with header/cache parity across shared hosting (`.htaccess` in `docs/HANDOVER.md`), static cloud (`public/_headers`), and unprivileged Nginx `Dockerfile` (`ubuntu:24.04` Blood builder -> `nginxinc/nginx-unprivileged:1.27-alpine`, `/healthz`, `/_blood/` & `/fonts/` immutable cache)
- **Last Verified:** 2026-12-29 (`[BB-002]`)
