# Milestones (`memory/MILESTONES.md`)

## Template Foundation (Completed — Stand-0 + 100% Blood Migration)

- [x] GitHub template repository structured (`SolidStateNetwork/Blueprint-Website`) with `MIT` license
- [x] Migrated completely to **100% Blood `v0.0.26`** (`workspace.blood`, `package.lock`, `./ssn`, `src/`, `tools/ssn_{core,cli,mcp,audit}/`)
- [x] Removed all legacy Python, Rust, Go, TypeScript, Node/npm, Astro, React, Tailwind CSS, Playwright, and `.mjs` files
- [x] Official `pkg/html` static generator + native `--site-*` CSS + 12 self-hosted `.woff2` fonts (`public/fonts/`) emitting `dist/`
- [x] DSGVO starter routes (`/`, `/impressum`, `/datenschutz`, `/404`), primitives, and unprivileged Nginx `Dockerfile` + `docs/HANDOVER.md` ready
- [x] Pure-Blood governance integrated (`./ssn init --stack blood`, `./ssn doctor`, `./ssn verify-governance`, active `.agents/hooks.json`, `ssn-memory` stdio MCP via `bsqlite`, 11 `ssn-*` subagents, 15 bundled skills incl. `blood-lang`)
- [x] `UX.md` v1 (12-section starter UX contract) and `DESIGN.md` token contract aligned with `AGENTS.md` (`## 5. Dev profile`)
- [x] Higgsfield / Nano Banana 3 credit-guarded skill (`invocation: user`) and `assets/manifest.json` configured
- [x] Pure-Blood Headless Chrome CDP verifier (`./ssn ui-verify`, `1440px`/`390px`, light/dark WCAG 2.1 AA) and SHA-pinned GitHub Actions CI configured

## Per-Client Website Checklist (Reset When Cloning Template)

- [ ] Run `./ssn bootstrap`, `./ssn init --stack blood`, `./ssn doctor`, and `./ssn kickoff --name "..." --domain "https://..." --register Sie`
- [ ] Complete `docs/BRIEF.md`, update `UX.md` routes/flows, define brand tokens in `DESIGN.md` & `src/styles/tokens.css`, and fill `src/data/site.json`
- [ ] Approve Higgsfield credit budget and generate initial `1K`/`2K` Nano Banana 3 assets logged in `assets/manifest.json`
- [ ] Build pages and components under `src/` using `pkg/html` and `--site-*` tokens
- [ ] Replace all legal and domain placeholders (`./ssn check-launch` passes)
- [ ] Pass `./ssn check`, `./ssn lint`, `./ssn test`, `./ssn verify-all`, and `./ssn ui-verify` (0 WCAG 2.1 AA findings)
- [ ] Deliver via Docker/Reverse-Proxy or static client handover (`docs/HANDOVER.md`)
