# Architecture Decision Records (`docs/DECISIONS.md`)

## ADR-001: 100% Pure-Blood v0.0.28 Workspace, Static Generator & Native HTTP Server

- **Date:** 2026-12-30
- **Status:** Accepted
- **Context:** Client websites built from this template require deterministic static output, strict capability boundaries, minimal supply-chain surface, and a single reproducible toolchain with zero multi-runtime sprawl.
- **Decision:** Author the entire repository in **Blood `v0.0.28`** (`anomalyco/blood`), SHA-256-locked in `package.lock`:
  1. Website package (`src/package.blood`): static generator (`site.main`) using official `pkg/html`, typed starter data (`src/data/*.blood`), `wasm32`-ready UI state island (`src/island.blood`), and native HTTP/1.1 production server (`site.server.main`).
  2. Governance package (`.agents/ssn/package.blood`): verification, multi-harness compiler, hooks, `bsqlite` stdio MCP (`ssn.mcp.main`), skill CLIs, and website commands (`ssn.site.*`).
- **Consequences:** Single verified toolchain, explicit `caps:` ceilings, zero shell/JS/TS/Python/Rust/Go/Nginx dependencies, and identical serving behavior across local preview, CI audits, and Docker containers.

## ADR-002: Typed Pure-Blood Stylesheet AST & WCAG 2.1 AA Token Contract

- **Date:** 2026-12-30
- **Status:** Accepted
- **Context:** Maintaining separate `.css` files weakens type safety, invites drift from `DESIGN.md`, and violates the repository's 100% Blood policy.
- **Decision:** Define the CSS AST (`src/styles/css_ast.blood`), light/dark `--site-*` token palettes (`src/styles/tokens.blood`), and component/layout rules (`src/styles/site_styles.blood`) directly in Blood. Enforce zero raw color literals outside `src/styles/tokens.blood` via `blood run ssn.site.verify_tokens.main`, assert WCAG 2.1 AA contrast ratios (`>= 4.5:1`) in unit tests, and emit content-hashed `dist/_blood/site.<hash>.css` at build time.
- **Consequences:** Compile-time checked styling, immutable 1-year asset caching, and automated contrast guarantees.

## ADR-003: Zero-JS Progressive HTML, Self-Hosted Fonts & `blood-browser v0.1.12` Airgap

- **Date:** 2026-12-30
- **Status:** Accepted
- **Context:** German client websites must prevent unconsented third-party network requests (DSGVO) and avoid heavy external browser installations in automated QA.
- **Decision:** Self-host Inter and JetBrains Mono `.woff2` fonts under `public/fonts/`, gate optional external embeds behind a zero-JS 2-click `<details>` + named `<iframe>` loader (`src/components/consent_embed.blood`), emit zero executable inline `<script>` tags, and run all visual, E2E, and Light/Dark WCAG 2.1 AA checks through `context-dot-dev/blood-browser v0.1.12` locked strictly to `--allow-origin http://127.0.0.1:<port> --allow-private-networks`.
- **Consequences:** Clean zero-cookie DSGVO baseline, fast sub-second headless audits, and zero external font/script CDNs.
