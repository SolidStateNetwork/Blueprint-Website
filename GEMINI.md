# GEMINI.md - AI Governance Pointer

Read and obey [`AGENTS.md`](./AGENTS.md) as the single source of truth before any action in this repository.

1. Operate strictly inside `CWD` (single-repository isolation).
2. Chat in German; write repository files, code, comments, and commits in English (end-user UI copy follows `docs/BRIEF.md`).
3. Never commit secrets, tokens, or `.env*` files; respect `.agents/hooks.json` guardrails and never spend Higgsfield credits without explicit user shotlist approval.
4. Follow [`UX.md`](./UX.md), [`DESIGN.md`](./DESIGN.md), and the 14 bundled skills under `.agents/skills/` (9 `ssn-*` + 5 website domain skills).
5. Ship via feature branch, green local/CI gates (`node verify-governance.mjs`, `npm run verify:all`, `npm run ui:verify`), PR, and merge commit.
6. Save the mandatory German final report to `test-results/reports/YYYY-MM-DD-HHMM-<short-name>.md`.
