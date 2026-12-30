# CLAUDE.md - AI Governance Pointer

Read and obey [`AGENTS.md`](./AGENTS.md) as the single source of truth before any action in this repository.

- Communicate with the user in German; write all code, comments, docs, and commit messages in English (German end-user copy follows `docs/BRIEF.md`).
- Load `.agents/skills/ssn-blood/SKILL.md` for Blood `v0.0.28` code and `.agents/skills/ssn-e2e/SKILL.md` for `blood-browser v0.1.12` verification.
- Run `blood check --all-errors`, `blood lint`, `blood run ssn.verify.main`, `blood run ssn.site.verify_tokens.main`, `blood test --all-reaching`, and `blood run ssn.site.ui_verify.main` before reporting completion.
- Save the mandatory German final report to `test-results/reports/YYYY-MM-DD-HHMM-<short-name>.md`.
