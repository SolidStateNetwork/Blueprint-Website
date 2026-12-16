# Engineering Blackbox (`memory/BLACKBOX.md`)

Append-only engineering log (newest entry first). Keep file `<= 650` lines; rotate older entries to `memory/archive/` when exceeded.

---

## [BB-001] 2026-12-16 — Initial Blueprint: Website Template Foundation

- **Scope:** Initialized `SolidStateNetwork/blueprint-website` as a private GitHub template repository modeled on SolidStateNetwork governance standards.
- **Architecture:** Established Astro 5 static output + React 19 islands + Tailwind v4 bound to `--site-*` tokens (`DESIGN.md`, `src/styles/tokens.css`), self-hosted Fontsource fonts, German legal starter routes (`/impressum`, `/datenschutz`, `/404`), and unprivileged Nginx `Dockerfile` + `docs/HANDOVER.md`.
- **Higgsfield Pipeline:** Added credit-guarded Nano Banana 3 workflow in `AGENTS.md`, `.agents/skills/higgsfield-web-assets/SKILL.md`, `docs/BRIEF.md`, and `assets/manifest.json`.
- **Governance & QA:** Added `.githooks/pre-commit` secret shield, `skills-lock.json` SHA-256 verification, `verify-lexicon-completeness.py`, Playwright `1440px`/`390px` + `axe-core` WCAG 2.1 AA runner (`scripts/ui-verify.mjs`), and GitHub Actions CI.
