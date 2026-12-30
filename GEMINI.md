# GEMINI.md - AI Governance Pointer

Read and obey [`AGENTS.md`](./AGENTS.md) as the single source of truth before any action in this repository.

1. Operate strictly inside `CWD` (single-repository isolation).
2. Chat in German; write repository files, code, comments, and commits in English (end-user UI copy follows `docs/BRIEF.md`).
3. Write 100% pure Blood `v0.0.28` (`workspace.blood`, `blood-lint.json`, `package.blood`, `package.lock`); never add `.css`, shell, JS/TS, Python, Rust, Go, or Nginx files.
4. Use `blood-browser v0.1.12` for all headless rendering, E2E tests, and WCAG 2.1 AA audits.
5. Never commit secrets, tokens, or `.env*` files; respect `.agents/hooks.json` guardrails.
6. Follow [`UX.md`](./UX.md), [`DESIGN.md`](./DESIGN.md), and the 15 bundled MIT skills under `.agents/skills/`.
7. Save the mandatory German final report to `test-results/reports/YYYY-MM-DD-HHMM-<short-name>.md`.
