# CLAUDE.md - AI Governance Pointer

Read and obey [`AGENTS.md`](./AGENTS.md) as the single source of truth before any action in this repository.

- Zero-dependency governance: `node init-project.mjs --stack ts`, `node init-project.mjs --doctor`, `node verify-governance.mjs`, local `ssn-memory` stdio MCP (`.mcp.json`), and active `.agents/hooks.json` guardrails.
- Load `.agents/skills/higgsfield-web-assets/SKILL.md` (`invocation: user`) before calling Higgsfield MCP or `@higgsfield/cli`; never spend credits without explicit shotlist approval.
- Follow [`UX.md`](./UX.md) and [`DESIGN.md`](./DESIGN.md) (`--site-*` tokens), preserve DSGVO self-hosted fonts, and pass `npm run verify:all` + `npm run ui:verify` before opening any PR.
- Emit and save the mandatory German final report under `test-results/reports/`.
