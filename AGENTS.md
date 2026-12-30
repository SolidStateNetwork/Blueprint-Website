# AGENTS.md - AI Engineering Manual & Governance for Blueprint: Website

> **MANDATORY DIRECTIVE FOR ALL AI AGENTS:** Read and obey every rule below before any action. Repository rules in `AGENTS.md` override all skill instructions.

## 1. Core Boundaries & Language

1. **Strict Single-Repository Isolation:** Operate 100% inside `CWD`. Never read, modify, or execute commands in sibling repositories (`../`).
2. **Language Standard:** Communicate with the user in **German** in chat. Write **100% of repository files, code, comments, documentation, commits, and PR bodies in English** (except German end-user website copy in `src/pages/`, `src/components/`, and `src/data/`, following the `Sie`/`Du` register defined in [`docs/BRIEF.md`](./docs/BRIEF.md)).
3. **Zero-Secret Policy:** Never commit API keys, tokens, `.env*` files, private keys (`*.key`, `*.pem`), or local workstation paths. Enforced by active [`.agents/hooks.json`](./.agents/hooks.json) guardrails (`blood run --offline ssn.hooks.pre_tool.main`) and `blood run ssn.verify.main`.
4. **100% Pure-Blood Policy & File Budgets:** Keep `.blood` modules `<= 300` lines, LF endings, zero `/* ... */` block comments, explicit types, and minimal `caps:` ceilings in [`workspace.blood`](./workspace.blood) and member `package.blood` files. Zero `.css`, `.sh`, `.js`, `.ts`, `.py`, `.rs`, `.go`, `.conf`, or data `.json` files are permitted in Git.
5. **DSGVO / Self-Hosting Invariants:**
   - Never load Google Fonts or third-party font/script CDNs from external origins. Use self-hosted `.woff2` files under `public/fonts/`.
   - Keep `/impressum`, `/datenschutz`, and `/404` present and reachable with zero executable inline JavaScript.
   - Maintain deterministic static output (`blood run site.main` -> `dist/`) plus the native Pure-Blood HTTP server (`blood run site.server.main`).

## 2. 100% Blood v0.0.28 Workspace & Governance Layer

- **Single Language & Toolchain:** **Blood `v0.0.28`** (`anomalyco/blood`, SHA-256 locked in [`package.lock`](./package.lock)) with `blood-browser v0.1.12` for zero-Chrome headless rendering and audits.
- **Workspace Members:**
  - [`src/package.blood`](./src/package.blood) (`site`) — static HTML/SVG/XML generator (`site.main`), typed CSS AST (`src/styles/{css_ast,tokens,site_styles}.blood` -> `/_blood/site.<hash>.css`), typed data (`src/data/{site_data,faq_data}.blood`), `wasm32`-ready island (`src/island.blood`), and native HTTP/1.1 static server (`site.server.main`).
  - [`.agents/ssn/package.blood`](./.agents/ssn/package.blood) (`ssn`) — governance (`ssn.verify.main`), harness compiler & doctor (`ssn.init.main`), hooks (`ssn.hooks.*`), local `bsqlite` stdio MCP (`ssn.mcp.main`), skills CLIs, and website commands (`ssn.site.{kickoff,check_launch,verify_tokens,ui_verify}.main`).
- **Knowledge Shells (`.ai/`):** `.ai/01-architecture.md` through `.ai/05-patterns.md` stay uninitialized placeholder shells in the Stand-0 template and are populated only during client project initialization.
- **Guardrails & Subagents:** Active guardrails live in [`.agents/hooks.json`](./.agents/hooks.json). Eleven specialized subagents live under `.agents/agents/ssn-*.md`.

## 3. UI, UX & Accessibility Governance

- **Source of Truth:** Structural flows, the 4-state matrix, and responsive reflow live in [`UX.md`](./UX.md) (`blood run ssn.ux.validate_ux.main -- UX.md --strict`). Visual tokens, surface polarity, and typography live in [`DESIGN.md`](./DESIGN.md), `src/styles/tokens.blood`, and `src/styles/site_styles.blood`.
- **Zero Raw Colors:** Never use raw `#hex`/`rgb()`/`hsl()`/`oklch()` literals or utility palette classes outside `src/styles/tokens.blood` (enforced by `blood run ssn.site.verify_tokens.main`).
- **Accessibility & Motion:** Honor `prefers-reduced-motion: reduce`, semantic landmarks, keyboard navigation, `>= 44x44px` mobile tap targets, zero horizontal overflow down to `320px`, and WCAG 2.1 AA contrast (`>= 4.5:1` body, `>= 3:1` UI/large text).

## 4. Verification & Delivery Workflow

Run all gates before declaring work complete:

- `blood pkg fetch && git diff --exit-code package.lock`
- `blood check --all-errors` and `blood lint`
- `blood run site.main`
- `blood run ssn.verify.main`
- `blood run ssn.site.verify_tokens.main`
- `blood run ssn.dev.arch_seam_audit.main -- --strict`
- `blood run ssn.dev.eval_routing.main`
- `blood run ssn.security.audit_deps_ci.main -- --strict`
- `blood run ssn.dev.worktree_board.main -- --board --strict`
- `blood run ssn.ux.validate_ux.main -- UX.md --strict`
- `blood test --all-reaching`
- `blood run ssn.site.ui_verify.main` (`blood-browser v0.1.12` loopback airgap `1440px` + `390px`, Light/Dark WCAG 2.1 AA)

## 5. Dev profile

- `quick-test`: `blood check --all-errors && blood run ssn.verify.main`
- `full-test`: `blood test --all-reaching && blood run ssn.site.ui_verify.main`
- `merge-gate`: `blood check --all-errors && blood lint && blood run ssn.verify.main && blood test --all-reaching`
- `high-risk`: `workspace.blood`, `blood-lint.json`, `package.lock`, `.agents/ssn/verify.blood`, `.agents/ssn/init.blood`, `.agents/hooks.json`, `.github/workflows/**`
- `file-limit`: `300`

## 6. On-Demand Skill Routing (15 Bundled MIT Skills)

| Task Domain                                            | Skill Path                                  |
| :----------------------------------------------------- | :------------------------------------------ |
| Blood `v0.0.28` language, ownership, caps & `pkg/html` | `.agents/skills/ssn-blood/SKILL.md`         |
| Pure-Blood `blood-browser v0.1.12` E2E tests           | `.agents/skills/ssn-e2e/SKILL.md`           |
| Architecture, planning, diff review, seam audit        | `.agents/skills/ssn-dev/SKILL.md`           |
| Branch, PR checks, merge automation                    | `.agents/skills/ssn-ship/SKILL.md`          |
| Dependency/CI & security hardening                     | `.agents/skills/ssn-security/SKILL.md`      |
| Visual design systems & `DESIGN.md` specs              | `.agents/skills/ssn-design/SKILL.md`        |
| `UX.md` flows, 4-state matrix & validation             | `.agents/skills/ssn-ux/SKILL.md`            |
| Motion tokens & reduced-motion choreography            | `.agents/skills/ssn-motion/SKILL.md`        |
| Visual/DOM/WCAG/SEO `blood-browser` verification       | `.agents/skills/ssn-visual-audit/SKILL.md`  |
| Deterministic zero-CDN SVG architecture diagrams       | `.agents/skills/ssn-canvas/SKILL.md`        |
| Documentation & release notes hygiene                  | `.agents/skills/ssn-docs/SKILL.md`          |
| Client brand kickoff & launch readiness (`user` only)  | `.agents/skills/site-kickoff/SKILL.md`      |
| Layout, `--site-*` tokens, responsive UI               | `.agents/skills/site-ui/SKILL.md`           |
| German website copy & `Sie`/`Du` consistency           | `.agents/skills/site-copy-de/SKILL.md`      |
| Technical SEO, Schema.org JSON-LD, GEO & CRO           | `.agents/skills/site-seo-cro/SKILL.md`      |

## 7. Final Report (Mandatory)

Emit a complete German final report as the final chat block of **every** task following [`docs/REPORT_TEMPLATE.md`](./docs/REPORT_TEMPLATE.md), and save it to gitignored `test-results/reports/YYYY-MM-DD-HHMM-<short-name>.md`. Never claim a test, screenshot, or WCAG check passed unless executed in this run with recorded output.
