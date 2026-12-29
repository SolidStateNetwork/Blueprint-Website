# AGENTS.md - AI Engineering Manual & Governance for Blueprint: Website

> **MANDATORY DIRECTIVE FOR ALL AI AGENTS:** Read and obey every rule below before any action. Repository rules in `AGENTS.md` override all skill instructions.

## 1. Core Boundaries & Language

1. **Strict Single-Repository Isolation:** Operate 100% inside `CWD`. Never read, modify, or execute commands in sibling repositories (`../`).
2. **Language Standard:** Communicate with the user in **German** in chat. Write **100% of repository files, code, comments, documentation, commits, and PR bodies in English** (except German end-user website copy in `src/pages/` and `src/components/`, following the `Sie`/`Du` register defined in [`docs/BRIEF.md`](./docs/BRIEF.md)).
3. **Zero-Secret Policy:** Never commit API keys, Higgsfield tokens, `.env*` files, private keys (`*.key`, `*.pem`), or local workstation paths. Enforced by [`.githooks/pre-commit`](./.githooks/pre-commit) (`git config core.hooksPath .githooks`), active [`.agents/hooks.json`](./.agents/hooks.json) guardrails (`.agents/hooks/ssn-*.mjs`), and [`verify-governance.mjs`](./verify-governance.mjs).
4. **Module Size & Typing Budget:** Keep `.ts`, `.tsx`, and `.astro` modules `< 500` lines, Node.js scripts (`.mjs`) `<= 300` lines, and `0` TypeScript `any` types (`npm run typecheck`).
5. **DSGVO / Self-Hosting Invariants:**
   - Never load Google Fonts or third-party font/script CDNs from external origins. Use self-hosted `@fontsource/*` packages or local `.woff2` files under `public/fonts/`.
   - Keep `/impressum`, `/datenschutz`, and `/404` present and reachable.
   - Maintain a pure static build (`output: "static"` -> `dist/`) so every site runs identically on SolidStateNetwork Docker/Traefik or any client webspace.

## 2. SSN Blueprint v3 Governance Layer

- **Zero-Dependency Init & Health:** Run `node init-project.mjs --stack ts` to project harness configs and [`typescript.md`](./.agents/stacks/typescript.md) (covers `**/*.astro`), and `node init-project.mjs --doctor` to audit local wiring.
- **Knowledge Placeholders (`.ai/`):** `.ai/01-architecture.md` through `.ai/05-patterns.md` remain 3-line placeholder shells in the raw template and are populated only during target project initialization.
- **Local Memory MCP (`ssn-memory`):** Zero-dependency stdio server (`.agents/mcp/ssn-memory-mcp.mjs`) configured in [`.mcp.json`](./.mcp.json), [`.vscode/mcp.json`](./.vscode/mcp.json), [`.cursor/mcp.json`](./.cursor/mcp.json), and [`opencode.json`](./opencode.json).
- **Guardrail Hooks & Subagents:** Active tool and lifecycle guardrails live in [`.agents/hooks.json`](./.agents/hooks.json) and `.agents/hooks/ssn-*.mjs` (never disable or bypass). Eleven specialized subagents live under `.agents/agents/ssn-*.md`.
- **Roles:** Architectural, founder, and security lenses live in `.agents/roles/{architect,founder,pentest}.md`.

## 3. UI, UX & Higgsfield Asset Governance

- **UX & Design Source of Truth:** Structural flows, the 4-state matrix, and responsive reflow live in [`UX.md`](./UX.md) (validated via `validate-ux.mjs UX.md --strict`). Visual tokens, surface polarity, and typography live in [`DESIGN.md`](./DESIGN.md) and [`src/styles/tokens.css`](./src/styles/tokens.css) (`--site-*` mapped into Tailwind v4 `@theme inline`).
- **3-Stage UI Gate & Zero Raw Colors:** Follow Inventory First -> Scoped Pattern Lookup (`<= 1` signature interaction per interactive section) -> Strict Theme Normalization (`site-ui`). Never use default Tailwind color palettes (`slate-*`..`rose-*`, `white`, `black`) or raw `#hex`/`rgb()`/`hsl()`/`oklch()` literals outside `tokens.css` (enforced by `npm run verify:tokens`).
- **Accessibility & Motion:** Honor `prefers-reduced-motion: reduce`, code-split heavy off-default React 19 views via `React.lazy()` with static fallbacks, and maintain WCAG 2.1 AA contrast, semantic landmarks, and keyboard navigation.
- **Higgsfield / Nano Banana 3 Credit Guardrail:** Load `.agents/skills/higgsfield-web-assets/SKILL.md` (`invocation: user`) before generating or editing visuals via Higgsfield MCP (`https://mcp.higgsfield.ai/mcp`) or `@higgsfield/cli`:
  1. Complete [`docs/BRIEF.md`](./docs/BRIEF.md) and [`DESIGN.md`](./DESIGN.md) first (0 credits).
  2. Present the planned shotlist and estimated credit cost and wait for explicit user approval before generating.
  3. Generate `1K`/`2K` concepts first; refine with single-object edits before `4K`/`8K` upscales or video.
  4. Record every generated asset in [`assets/manifest.json`](./assets/manifest.json).

## 4. Delivery Workflow (Branch, PR, Green CI)

Never commit or push directly to `main` (except initial repository bootstrap) and never use `--no-verify` or force-push:

1. Create a focused `<type>/<slug>` branch from up-to-date `main`.
2. Implement changes within owned boundaries, update [`memory/PROJECT_STATE.md`](./memory/PROJECT_STATE.md) and [`memory/MILESTONES.md`](./memory/MILESTONES.md) when applicable, and prepend the next sequential `[BB-XXX]` entry to [`memory/BLACKBOX.md`](./memory/BLACKBOX.md).
3. Run all verification gates until every command exits `0`:
   - `node verify-governance.mjs`
   - `node --test tests/*.test.mjs`
   - `node .agents/skills/ssn-dev/scripts/arch-seam-audit.mjs --strict`
   - `node .agents/skills/ssn-security/scripts/audit-deps-ci.mjs --strict`
   - `node .agents/skills/ssn-ux/scripts/validate-ux.mjs UX.md --strict`
   - `npm run verify:all` (`format:check`, `typecheck`, `build`, `node verify-governance.mjs`, `verify:lexicon`, `verify:tokens`, `verify:audit`)
   - `npm run ui:verify` (Playwright `1440px` + `390px`, light/dark `axe-core` WCAG 2.1 AA across all routes)
4. Push branch, open PR against `main`, wait for green GitHub Actions CI, merge via `gh pr merge --merge --delete-branch`, and confirm `main` CI turns green.

## 5. Dev profile

- `quick-test`: `node verify-governance.mjs`
- `full-test`: `node --test tests/*.test.mjs && npm run verify:all && npm run ui:verify`
- `merge-gate`: `npm run verify:all && npm run ui:verify`
- `high-risk`: `verify-governance.mjs`, `init-project.mjs`, `.agents/hooks.json`, `.ai/06-roe-scope.md`, `.github/workflows/**`
- `file-limit`: `300`

## 6. On-Demand Skill Routing (14 Bundled Skills)

Canonical skills live under [`.agents/skills/`](./.agents/skills/) and are verified by [`verify-governance.mjs`](./verify-governance.mjs):

| Task Domain                                             | Skill Path                                      |
| :------------------------------------------------------ | :---------------------------------------------- |
| Architecture, planning, diff review, seam audit         | `.agents/skills/ssn-dev/SKILL.md`               |
| Branch, PR checks, merge automation                     | `.agents/skills/ssn-ship/SKILL.md`              |
| Dependency/CI & security hardening                      | `.agents/skills/ssn-security/SKILL.md`          |
| Visual design systems & `DESIGN.md` specs               | `.agents/skills/ssn-design/SKILL.md`            |
| `UX.md` flows, 4-state matrix & validation              | `.agents/skills/ssn-ux/SKILL.md`                |
| Motion tokens & reduced-motion choreography             | `.agents/skills/ssn-motion/SKILL.md`            |
| Visual/DOM/WCAG/SEO verification & showcase cards       | `.agents/skills/ssn-visual-audit/SKILL.md`      |
| Interactive architecture/diagram canvas & SVG export    | `.agents/skills/ssn-canvas/SKILL.md`            |
| Documentation & release notes hygiene                   | `.agents/skills/ssn-docs/SKILL.md`              |
| Client brand kickoff & launch readiness (`user` only)   | `.agents/skills/site-kickoff/SKILL.md`          |
| Layout, `--site-*` tokens, responsive UI                | `.agents/skills/site-ui/SKILL.md`               |
| German website copy & `Sie`/`Du` consistency            | `.agents/skills/site-copy-de/SKILL.md`          |
| Technical SEO, Schema.org JSON-LD, GEO & CRO            | `.agents/skills/site-seo-cro/SKILL.md`          |
| Higgsfield / Nano Banana 3 asset pipeline (`user` only) | `.agents/skills/higgsfield-web-assets/SKILL.md` |

## 7. Final Report (Mandatory)

Emit a complete German final report as the final chat block of **every** task (including read-only, STOP, or failed runs) following [`docs/REPORT_TEMPLATE.md`](./docs/REPORT_TEMPLATE.md), and save it to gitignored `test-results/reports/YYYY-MM-DD-HHMM-<short-name>.md`. Never claim a test, screenshot, or `axe` check passed unless executed in this run with recorded output.
