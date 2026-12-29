# AGENTS.md - AI Engineering Manual & Governance for Blueprint: Website

> **MANDATORY DIRECTIVE FOR ALL AI AGENTS:** Read and obey every rule below before any action. Repository rules in `AGENTS.md` override all skill instructions.

## 1. Core Boundaries & Language

1. **Strict Single-Repository Isolation:** Operate 100% inside `CWD`. Never read, modify, or execute commands in sibling repositories (`../`).
2. **Language Standard:** Communicate with the user in **German** in chat. Write **100% of repository files, code, comments, documentation, commits, and PR bodies in English** (except German end-user website copy in `src/pages/`, `src/components/`, `src/config/`, and `src/data/`, following the `Sie`/`Du` register defined in [`docs/BRIEF.md`](./docs/BRIEF.md)).
3. **Zero-Secret Policy:** Never commit API keys, Higgsfield tokens, `.env*` files, private keys (`*.key`, `*.pem`), or local workstation paths. Enforced by [`.githooks/pre-commit`](./.githooks/pre-commit) (`git config core.hooksPath .githooks`), active [`.agents/hooks.json`](./.agents/hooks.json) guardrails (`./ssn hook`), and `./ssn verify-governance`.
4. **Module Size, Typing & Capability Budget:** Keep `.blood` modules and shell scripts (`./ssn`) `<= 300` lines, explicit types with minimal `caps:` ceilings in [`workspace.blood`](./workspace.blood) and member `package.blood` files, and `0` warnings in `blood check --all-errors` and `blood lint`.
5. **DSGVO / Self-Hosting Invariants:**
   - Never load Google Fonts or third-party font/script CDNs from external origins. Use self-hosted `.woff2` files under `public/fonts/`.
   - Keep `/impressum`, `/datenschutz`, and `/404` present and reachable.
   - Maintain a pure static build (`site.main` -> `dist/`) so every site runs identically on SolidStateNetwork Docker/Traefik or any client webspace.

## 2. 100% Blood v0.0.26 Workspace & Governance Layer

- **Single Language & Toolchain:** The entire repository uses **Blood `v0.0.26`** (`anomalyco/blood`) with zero external runtimes. All dependencies are SHA-256 locked in [`package.lock`](./package.lock).
- **Unified POSIX Runner (`./ssn`):** Run `./ssn bootstrap` (SHA-256-verified Blood install), `./ssn init --stack blood` (multi-harness projection + `.agents/stacks/blood.md`), and `./ssn doctor` (local health audit).
- **Workspace Members:**
  - [`src/package.blood`](./src/package.blood) (`site`, `site.main`) — static HTML generator via official `pkg/html` (`caps: []`) emitting `dist/` and hashed `/_blood/site.<sha256-8>.css`.
  - [`tools/ssn_core/package.blood`](./tools/ssn_core/package.blood) (`ssn_core`) — pure library for parsers, shield hygiene, lexicon/tokens, seams, UX validator, and harness compilation.
  - [`tools/ssn_cli/package.blood`](./tools/ssn_cli/package.blood) (`ssn_cli`) — governance, verify, init/doctor/clean, kickoff, hooks, and dev utilities.
  - [`tools/ssn_mcp/package.blood`](./tools/ssn_mcp/package.blood) (`ssn_mcp`) — local `ssn-memory` stdio MCP server (`pkg/mcp` + `pkg/sql.sqlite` / `bsqlite`).
  - [`tools/ssn_audit/package.blood`](./tools/ssn_audit/package.blood) (`ssn_audit`) — loopback HTTP static server + RFC 6455 WS Headless Chrome CDP auditor (`./ssn ui-verify`, `./ssn visual-audit`).
- **Knowledge Placeholders (`.ai/`):** `.ai/01-architecture.md` through `.ai/05-patterns.md` remain 3-line placeholder shells in the raw template and are populated only during target project initialization.
- **Guardrail Hooks & Subagents:** Active guardrails live in [`.agents/hooks.json`](./.agents/hooks.json) calling `./ssn hook`. Eleven specialized subagents live under `.agents/agents/ssn-*.md`.
- **Roles:** Architectural, founder, and security lenses live in `.agents/roles/{architect,founder,pentest}.md`.

## 3. UI, UX & Higgsfield Asset Governance

- **UX & Design Source of Truth:** Structural flows, the 4-state matrix, and responsive reflow live in [`UX.md`](./UX.md) (validated via `./ssn validate-ux UX.md --strict`). Visual tokens, surface polarity, and typography live in [`DESIGN.md`](./DESIGN.md), [`src/styles/tokens.css`](./src/styles/tokens.css), and [`src/styles/site.css`](./src/styles/site.css).
- **3-Stage UI Gate & Zero Raw Colors:** Follow Inventory First -> Scoped Pattern Lookup -> Strict Theme Normalization (`site-ui`). Never use raw `#hex`/`rgb()`/`hsl()`/`oklch()` literals outside `src/styles/tokens.css` (enforced by `./ssn verify-tokens`).
- **Accessibility & Motion:** Honor `prefers-reduced-motion: reduce`, maintain semantic landmarks, keyboard navigation, `>= 44px` mobile tap targets, and WCAG 2.1 AA contrast (`>= 4.5:1` body, `>= 3:1` UI/large text).
- **Higgsfield / Nano Banana 3 Credit Guardrail:** Load `.agents/skills/higgsfield-web-assets/SKILL.md` (`invocation: user`) before generating or editing visuals via Higgsfield MCP (`https://mcp.higgsfield.ai/mcp`) or CLI:
  1. Complete [`docs/BRIEF.md`](./docs/BRIEF.md) and [`DESIGN.md`](./DESIGN.md) first (0 credits).
  2. Present the planned shotlist and estimated credit cost and wait for explicit user approval before generating.
  3. Generate `1K`/`2K` concepts first; refine with single-object edits before `4K`/`8K` upscales or video.
  4. Record every generated asset in [`assets/manifest.json`](./assets/manifest.json).

## 4. Delivery Workflow (Branch, PR, Green CI)

Never commit or push directly to `main` and never use `--no-verify` or force-push:

1. Create a focused `<type>/<slug>` branch from up-to-date `main`.
2. Implement changes within owned boundaries, update [`memory/PROJECT_STATE.md`](./memory/PROJECT_STATE.md) and [`memory/MILESTONES.md`](./memory/MILESTONES.md) when applicable, and prepend the next sequential `[BB-XXX]` entry to [`memory/BLACKBOX.md`](./memory/BLACKBOX.md).
3. Run all verification gates until every command exits `0`:
   - `./ssn check` (`blood check --all-errors`)
   - `./ssn lint` (`blood lint`)
   - `./ssn test` (`blood test --all-reaching`)
   - `./ssn verify-governance`
   - `./ssn arch-seam-audit --strict`
   - `./ssn audit-deps-ci --strict`
   - `./ssn validate-ux UX.md --strict`
   - `./ssn verify-all`
   - `./ssn ui-verify` (Headless Chrome CDP `1440px` + `390px`, light/dark WCAG 2.1 AA across all routes)
4. Push branch, open PR against `main`, wait for green GitHub Actions CI, merge via `gh pr merge --merge --delete-branch`, and confirm `main` CI turns green.

## 5. Dev profile

- `quick-test`: `./ssn check`
- `full-test`: `./ssn verify-all && ./ssn ui-verify`
- `merge-gate`: `./ssn verify-all && ./ssn ui-verify`
- `high-risk`: `ssn`, `workspace.blood`, `package.lock`, `tools/ssn_core/**`, `.agents/hooks.json`, `.github/workflows/**`
- `file-limit`: `300`

## 6. On-Demand Skill Routing (15 Bundled Skills)

Canonical skills live under [`.agents/skills/`](./.agents/skills/) and are verified by `./ssn verify-governance`:

| Task Domain                                             | Skill Path                                      |
| :------------------------------------------------------ | :---------------------------------------------- |
| Blood `v0.0.26` language, ownership, caps & `pkg/html`  | `.agents/skills/blood-lang/SKILL.md`            |
| Architecture, planning, diff review, seam audit         | `.agents/skills/ssn-dev/SKILL.md`               |
| Branch, PR checks, merge automation                     | `.agents/skills/ssn-ship/SKILL.md`              |
| Dependency/CI & security hardening                      | `.agents/skills/ssn-security/SKILL.md`          |
| Visual design systems & `DESIGN.md` specs               | `.agents/skills/ssn-design/SKILL.md`            |
| `UX.md` flows, 4-state matrix & validation              | `.agents/skills/ssn-ux/SKILL.md`                |
| Motion tokens & reduced-motion choreography             | `.agents/skills/ssn-motion/SKILL.md`            |
| Visual/DOM/WCAG/SEO CDP verification                    | `.agents/skills/ssn-visual-audit/SKILL.md`      |
| Deterministic zero-CDN SVG architecture diagrams        | `.agents/skills/ssn-canvas/SKILL.md`            |
| Documentation & release notes hygiene                   | `.agents/skills/ssn-docs/SKILL.md`              |
| Client brand kickoff & launch readiness (`user` only)   | `.agents/skills/site-kickoff/SKILL.md`          |
| Layout, `--site-*` tokens, responsive UI                | `.agents/skills/site-ui/SKILL.md`               |
| German website copy & `Sie`/`Du` consistency            | `.agents/skills/site-copy-de/SKILL.md`          |
| Technical SEO, Schema.org JSON-LD, GEO & CRO            | `.agents/skills/site-seo-cro/SKILL.md`          |
| Higgsfield / Nano Banana 3 asset pipeline (`user` only) | `.agents/skills/higgsfield-web-assets/SKILL.md` |

## 7. Final Report (Mandatory)

Emit a complete German final report as the final chat block of **every** task (including read-only, STOP, or failed runs) following [`docs/REPORT_TEMPLATE.md`](./docs/REPORT_TEMPLATE.md), and save it to gitignored `test-results/reports/YYYY-MM-DD-HHMM-<short-name>.md`. Never claim a test, screenshot, or WCAG check passed unless executed in this run with recorded output.
