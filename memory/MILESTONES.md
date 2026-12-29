# Milestones (`memory/MILESTONES.md`)

## Template Foundation (Completed — Stand-0)

- [x] GitHub template repository structured (`SolidStateNetwork/Blueprint-Website`) with `MIT` license
- [x] Astro 7 + React 19 + Tailwind CSS v4 (`--site-*` tokens) + self-hosted `@fontsource/*` fonts scaffolded
- [x] DSGVO starter routes (`/`, `/impressum`, `/datenschutz`, `/404`), primitives, and unprivileged Nginx `Dockerfile` + `docs/HANDOVER.md` ready
- [x] SSN Blueprint v3 zero-dependency governance integrated (`init-project.mjs`, `verify-governance.mjs`, active `.agents/hooks.json`, `ssn-memory` stdio MCP, 11 `ssn-*` subagents, 14 bundled skills)
- [x] `UX.md` v1 (12-section starter UX contract) and `DESIGN.md` token contract aligned with `AGENTS.md` (`## 5. Dev profile`)
- [x] Higgsfield / Nano Banana 3 credit-guarded skill (`invocation: user`) and `assets/manifest.json` configured
- [x] Playwright `1440px`/`390px` + light/dark `axe-core` WCAG 2.1 AA gate, unit test suite, and SHA-pinned GitHub Actions v7 CI configured

## Per-Client Website Checklist (Reset When Cloning Template)

- [ ] Run `npm ci --ignore-scripts`, `node init-project.mjs --stack ts`, and `npm run kickoff`
- [ ] Complete `docs/BRIEF.md`, update `UX.md` routes/flows, define brand tokens in `DESIGN.md` & `src/styles/tokens.css`, and fill `src/config/site.ts`
- [ ] Approve Higgsfield credit budget and generate initial `1K`/`2K` Nano Banana 3 assets logged in `assets/manifest.json`
- [ ] Build pages and interactive React 19 islands using `--site-*` tokens
- [ ] Replace all legal and domain placeholders (`npm run check:launch` passes)
- [ ] Pass `node verify-governance.mjs`, `node --test tests/*.test.mjs`, `npm run verify:all`, and `npm run ui:verify` (0 WCAG 2.1 AA violations)
- [ ] Deliver via Docker/Reverse-Proxy or static client handover (`docs/HANDOVER.md`)
