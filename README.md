# SolidStateNetwork Blueprint: Website

A 100% Pure-Blood (`anomalyco/blood` `v0.0.28`) static website and governance template repository powered by official `pkg/html`, a typed Pure-Blood stylesheet AST, self-hosted `.woff2` fonts, a zero-JS progressive HTML/CSS architecture with an optional `wasm32` island, a native Pure-Blood HTTP/1.1 production server, and **`blood-browser v0.1.12`** for zero-external-browser visual, E2E, and WCAG 2.1 AA audits.

This template contains zero `.css`, `.sh`, `.js`, `.ts`, `.py`, `.rs`, `.go`, Nginx, or data `.json` files.

```mermaid
flowchart LR
  subgraph Repo["Stand-0 Template (100% Pure Blood v0.0.28)"]
    WS["workspace.blood + blood-lint.json"]
    SRC["src/ (Typed CSS AST, Data, SSG, Wasm Island, HTTP Server)"]
    SSN[".agents/ssn/ (Verify, Init, Hooks, bsqlite MCP, 15 Skills, Site CLI)"]
  end

  DIST["dist/ (HTML, /_blood/site.<hash>.css, /fonts/*.woff2)"]
  BB["blood-browser v0.1.12 (Loopback Airgap WCAG 2.1 AA)"]

  WS --> SRC & SSN
  SRC --> DIST
  SSN --> BB
  DIST --> BB
```

## Requirements

- **Blood `0.0.28`** (`blood --version`) with `clang >= 16` and `lld`
- **`blood-browser 0.1.12`** (`blood-browser version`) and `fonts-liberation` on Linux
- **Git** (`gh` optional for PR workflows)

## Quick Start

```sh
# 1. Fetch verified Blood dependencies & check environment
blood pkg fetch
blood run ssn.init.main -- --doctor

# 2. Initialize client brand metadata (rewrites typed src/data/*.blood)
blood run ssn.site.kickoff.main -- --name "Muster GmbH" --domain "https://muster.de" --register Sie

# 3. Verify governance, tokens, seams, routing, security, UX & tests
blood check --all-errors
blood lint
blood run site.main
blood run ssn.verify.main
blood run ssn.site.verify_tokens.main
blood run ssn.dev.arch_seam_audit.main -- --strict
blood run ssn.dev.eval_routing.main
blood run ssn.security.audit_deps_ci.main -- --strict
blood run ssn.dev.worktree_board.main -- --board --strict
blood run ssn.ux.validate_ux.main -- UX.md --strict
blood test --all-reaching
blood run ssn.site.ui_verify.main
```

## Documentation

| File | Purpose |
| :--- | :--- |
| [`AGENTS.md`](./AGENTS.md) | Binding governance rules, Dev profile, and skill routing |
| [`DESIGN.md`](./DESIGN.md) | Semantic `--site-*` token contract and typography scale |
| [`UX.md`](./UX.md) | 12-section structural UX contract and 4-state matrix |
| [`docs/BRIEF.md`](./docs/BRIEF.md) | Client brief, `Sie`/`Du` register, and brand palette |
| [`docs/DECISIONS.md`](./docs/DECISIONS.md) | Architecture Decision Records (`ADR-001`..`ADR-003`) |
| [`docs/ENVIRONMENTS.md`](./docs/ENVIRONMENTS.md) | Blood `v0.0.28` and `blood-browser v0.1.12` setup |
| [`docs/HANDOVER.md`](./docs/HANDOVER.md) | Static hosting, Docker Pure-Blood server, and launch checklist |
| [`docs/ROADMAP.md`](./docs/ROADMAP.md) | Planned Blood-first migration, reference site, and acceptance criteria |
| [`docs/REPORT_TEMPLATE.md`](./docs/REPORT_TEMPLATE.md) | Mandatory German final report template |

## License

MIT — Copyright (c) 2026 SolidStateNetwork. See [`LICENSE`](./LICENSE).
