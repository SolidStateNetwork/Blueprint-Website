# Milestones (`memory/MILESTONES.md`)

## Template Foundation (Completed)

- [x] Private GitHub repository created (`SolidStateNetwork/blueprint-website`)
- [x] Astro 7 + React 19 + Tailwind v4 (`--site-*` tokens) + self-hosted fonts scaffolded
- [x] DSGVO starter pages (`/impressum`, `/datenschutz`, `/404`) and `Dockerfile` (`gzip` + header inheritance) + `docs/HANDOVER.md` added
- [x] SolidStateNetwork governance (`AGENTS.md`, `DESIGN.md`, `memory/*`, `.githooks/pre-commit`, 3-stage UI/theme token gate `verify:tokens`) configured
- [x] Higgsfield / Nano Banana 3 credit-guarded skill and `assets/manifest.json` added
- [x] Playwright `1440px`/`390px` (with lazy-media scroll hydration) + `axe-core` WCAG 2.1 AA gate and GitHub Actions CI verified

## Per-Client Website Checklist (Reset When Cloning Template)

- [ ] Run `npm run kickoff` and `site-kickoff`: complete `docs/BRIEF.md`, define custom brand tokens in `DESIGN.md` & `src/styles/tokens.css`, and complete `src/config/site.ts`
- [ ] Approve Higgsfield credit budget and generate initial `1K`/`2K` Nano Banana 3 assets
- [ ] Build pages and interactive React 19 islands using `--site-*` tokens
- [ ] Replace all legal and domain placeholders (`npm run check:launch` passes)
- [ ] Pass `npm run verify:all` and `npm run ui:verify` (0 WCAG 2.1 AA violations)
- [ ] Deliver via Docker/Reverse-Proxy or static client handover (`docs/HANDOVER.md`)
