# Milestones (`memory/MILESTONES.md`)

## Template Foundation (Completed — Stand-0)

- [x] GitHub template repository initialized (`SolidStateNetwork/Blueprint-Website`, `MIT` license)
- [x] 100% Pure **Blood `v0.0.28`** workspace (`workspace.blood`, `blood-lint.json`, `package.lock`, `src/`, `.agents/ssn/`) with zero foreign languages
- [x] Typed Pure-Blood CSS AST (`src/styles/{css_ast,tokens,site_styles}.blood`) emitting hashed `/_blood/site.<hash>.css` + 12 self-hosted `.woff2` fonts (`public/fonts/`)
- [x] Zero-JS progressive DSGVO starter routes (`/`, `/impressum`, `/datenschutz`, `/404`), 2-click `<details>` + `<iframe>` consent embed, and `wasm32`-ready island (`src/island.blood`)
- [x] Native Pure-Blood HTTP/1.1 static server (`site.server.main`) and non-root multi-stage `Dockerfile`
- [x] `SolidStateNetwork` governance engine (`.agents/ssn/`), `bsqlite` stdio MCP (`ssn.mcp.main`), active `.agents/hooks.json`, 11 `ssn-*` subagents, 15 bundled MIT skills, and 5 `.ai/01..05-*.md` shells
- [x] Loopback-airgapped **`blood-browser v0.1.12`** E2E & Light/Dark WCAG 2.1 AA verification (`blood run ssn.site.ui_verify.main`) and SHA-256-pinned GitHub Actions CI

## Planned Template Work

See the [template roadmap](../docs/ROADMAP.md) for the Blood-first migration, design pilot, and separate acceptance gates. These are not per-client launch tasks.

## Per-Client Website Checklist (Reset When Cloning Template)

- [ ] Run `blood pkg fetch`, `blood run ssn.init.main -- --stack blood`, `blood run ssn.init.main -- --doctor`, and `blood run ssn.site.kickoff.main -- --name "..." --domain "https://..." --register Sie`
- [ ] Complete `docs/BRIEF.md`, update `UX.md` routes/flows, define brand tokens in `DESIGN.md` & `src/styles/tokens.blood`, and fill `src/data/site_data.blood`
- [ ] Build pages and components under `src/` using `pkg/html` and `--site-*` token constants
- [ ] Replace all legal and domain placeholders (`blood run ssn.site.check_launch.main` passes)
- [ ] Pass `blood check --all-errors`, `blood lint`, `blood run ssn.verify.main`, `blood run ssn.site.verify_tokens.main`, `blood test --all-reaching`, and `blood run ssn.site.ui_verify.main`
- [ ] Deliver via Pure-Blood Docker container or static upload (`docs/HANDOVER.md`)
