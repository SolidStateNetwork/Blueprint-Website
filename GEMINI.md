# GEMINI.md - AI Governance Pointer

Read and obey [`AGENTS.md`](./AGENTS.md) as the single source of truth before any action in this repository.

1. Operate strictly inside `CWD` (single-repository isolation).
2. Chat in German; write repository files, code, comments, and commits in English (end-user UI copy follows `docs/BRIEF.md`).
3. Write 100% pure Blood `v0.0.26` (`workspace.blood`, `package.blood`, `package.lock`, `./ssn`); never reintroduce legacy scripting or JS frameworks.
4. Never commit secrets, tokens, or `.env*` files; respect `.agents/hooks.json` guardrails and never spend Higgsfield credits without explicit user shotlist approval.
5. Follow [`UX.md`](./UX.md), [`DESIGN.md`](./DESIGN.md), and the 15 bundled skills under `.agents/skills/` (`blood-lang` + 9 `ssn-*` + 5 website domain skills).
6. Ship via feature branch, green local/CI gates (`./ssn verify-all`, `./ssn ui-verify`), PR, and merge commit.
7. Save the mandatory German final report to `test-results/reports/YYYY-MM-DD-HHMM-<short-name>.md`.
