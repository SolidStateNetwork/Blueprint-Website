# Blueprint: Website

Production-ready GitHub template repository for building fast, DSGVO-compliant static client websites written **100% in Blood (`v0.0.26`)** using official `pkg/html` (`caps: []`), native `--site-*` CSS design tokens, self-hosted `.woff2` fonts, a credit-guarded **Higgsfield / Nano Banana 3** visual asset pipeline, and a pure-Blood **SolidStateNetwork** governance layer.

## Why This Template Exists

- **Static-first client handover:** `./ssn build` compiles and runs `site.main` to emit pure static HTML, SHA-256-hashed CSS (`/_blood/site.<hash>.css`), self-hosted fonts (`/fonts/*.woff2`), `sitemap.xml`, `robots.txt`, and `_headers` into `dist/` — deployable to shared hosting (Strato, IONOS, All-Inkl, Hetzner), Cloudflare Pages, or the included unprivileged Nginx `Dockerfile`.
- **100% Blood toolchain & tooling:** Every package (`src`, `tools/ssn_core`, `tools/ssn_cli`, `tools/ssn_mcp`, `tools/ssn_audit`) is declared in [`workspace.blood`](./workspace.blood) and locked in [`package.lock`](./package.lock) with SHA-256 verification and minimal capability ceilings.
- **DSGVO baseline out of the box:** Self-hosted Inter and JetBrains Mono `.woff2` files under `public/fonts/` (zero external font/script CDNs), zero default tracking cookies, plus `/impressum`, `/datenschutz`, and `/404` routes.
- **Pure-Blood governance & QA:** Unified POSIX runner [`./ssn`](./ssn), multi-harness compiler (`./ssn init --stack blood` / `./ssn doctor`), local `ssn-memory` stdio MCP (`pkg/mcp` + `pkg/sql.sqlite` / `bsqlite`), active `.agents/hooks.json` guardrails, 11 `ssn-*` subagents, 15 bundled skills (`blood-lang` + 9 `ssn-*` + 5 website domain skills), `UX.md` v1, `DESIGN.md`, `.githooks/pre-commit`, and a native Headless Chrome CDP verifier (`./ssn ui-verify`, `1440px` + `390px`, light & dark WCAG 2.1 AA).

## Quick Start (New Client Website)

1. Click **Use this template** on GitHub to create a new client repository.
2. Clone the repository, bootstrap SHA-256-verified Blood `v0.0.26`, project harness artifacts, and initialize client metadata + local git hooks:
   ```sh
   ./ssn bootstrap
   ./ssn init --stack blood
   ./ssn doctor
   ./ssn kickoff --name "Company Name" --domain "https://company.de" --register Sie
   ```
3. Complete [`docs/BRIEF.md`](./docs/BRIEF.md), [`UX.md`](./UX.md), [`DESIGN.md`](./DESIGN.md), [`src/styles/tokens.css`](./src/styles/tokens.css), and [`src/data/site.json`](./src/data/site.json).
4. Build and preview locally:
   ```sh
   ./ssn build
   ./ssn preview 4321
   ```
5. Run all quality gates before opening a PR (and `./ssn check-launch` before client go-live):
   ```sh
   ./ssn check
   ./ssn lint
   ./ssn test
   ./ssn verify-all
   ./ssn ui-verify
   ```

## Repository Structure

| Path                                             | Purpose                                                                      |
| :----------------------------------------------- | :--------------------------------------------------------------------------- |
| [`AGENTS.md`](./AGENTS.md)                       | Authoritative AI governance, credit guardrails, Dev profile, and PR workflow |
| [`workspace.blood`](./workspace.blood)           | Blood `v0.0.26` workspace manifest, members, and capability grants           |
| [`package.lock`](./package.lock)                 | SHA-256-locked verified Blood dependencies                                   |
| [`ssn`](./ssn)                                   | Unified POSIX runner invoking Blood CLI, site builder, MCP, hooks, and CDP   |
| [`UX.md`](./UX.md)                               | 12-section starter UX specification, 4-state matrix, and responsive reflow   |
| [`DESIGN.md`](./DESIGN.md)                       | Design dial, `--site-*` token contract, and typography rules                 |
| [`docs/BRIEF.md`](./docs/BRIEF.md)               | Client brief, `Sie`/`Du` register, and Higgsfield shotlist                   |
| [`docs/HANDOVER.md`](./docs/HANDOVER.md)         | Deployment guide for shared hosting, static cloud, and Docker/Traefik        |
| [`docs/ENVIRONMENTS.md`](./docs/ENVIRONMENTS.md) | Local/Cloud VM setup, Blood `v0.0.26`, Higgsfield MCP/CLI, and Chrome CDP    |
| [`assets/manifest.json`](./assets/manifest.json) | Reproducible log of generated Higgsfield / Nano Banana 3 assets              |
| [`src/`](./src/)                                 | Pure-Blood static site generator (`site.main`), components, pages, and CSS   |
| [`tools/ssn_core/`](./tools/ssn_core/)           | Pure-Blood governance library (parsers, shield, lexicon, tokens, seams)      |
| [`tools/ssn_cli/`](./tools/ssn_cli/)             | Pure-Blood CLI for verify, init/doctor/clean, kickoff, hooks, and dev tools  |
| [`tools/ssn_mcp/`](./tools/ssn_mcp/)             | Pure-Blood `ssn-memory` stdio MCP server backed by `bsqlite`                 |
| [`tools/ssn_audit/`](./tools/ssn_audit/)         | Pure-Blood loopback HTTP server + RFC 6455 WS Headless Chrome CDP auditor    |
| [`.agents/skills/`](./.agents/skills/)           | 15 canonical skills (`blood-lang` + 9 `ssn-*` + 5 website domain skills)     |
| [`.agents/agents/`](./.agents/agents/)           | 11 specialized `ssn-*` subagent definitions                                  |
| [`memory/`](./memory/)                           | `PROJECT_STATE.md`, `BLACKBOX.md` (`[BB-XXX]`), and `MILESTONES.md`          |
| [`Dockerfile`](./Dockerfile)                     | Ubuntu Blood builder -> unprivileged Nginx serving `dist/` on port `8080`    |
