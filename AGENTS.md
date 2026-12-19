# AGENTS.md - AI Engineering Manual & Governance for Blueprint: Website

> **MANDATORY DIRECTIVE FOR ALL AI AGENTS:** Read and obey every rule below before any action. Repository rules in `AGENTS.md` override all skill instructions.

## 1. Core Boundaries & Language

1. **Strict Single-Repository Isolation:** Operate 100% inside `CWD`. Never read, modify, or execute commands in sibling repositories (`../`).
2. **Language Standard:** Communicate with the user in **German** in chat. Write **100% of repository files, code, comments, documentation, commits, and PR bodies in English** (except German end-user website copy in `src/pages/` and `src/components/`, following the `Sie`/`Du` register defined in [`docs/BRIEF.md`](./docs/BRIEF.md)).
3. **Zero-Secret Policy:** Never commit API keys, Higgsfield tokens, `.env*` files, private keys (`*.key`, `*.pem`), or internal workstation paths. Enforced by `.githooks/pre-commit` (`git config core.hooksPath .githooks`) and `.agents/scripts/verify-lexicon-completeness.mjs`.
4. **Module Size & Typing Budget:** Keep `.ts`, `.tsx`, and `.astro` modules `< 500` lines, Node.js scripts (`.mjs`) `< 300` lines, and `0` TypeScript `any` types (`npm run typecheck`).
5. **DSGVO / Self-Hosting Invariants:**
   - Never load Google Fonts or third-party font/script CDNs from external origins. Use self-hosted `@fontsource/*` packages or local `.woff2` files under `public/fonts/`.
   - Keep `/impressum`, `/datenschutz`, and `/404` present and reachable.
   - Maintain a pure static build (`output: "static"` -> `dist/`) so every site runs identically on SolidStateNetwork Docker/Traefik or any client webspace.

## 2. Higgsfield & Nano Banana 3 Asset Governance (Credit Guardrail)

Load [`.agents/skills/higgsfield-web-assets/SKILL.md`](./.agents/skills/higgsfield-web-assets/SKILL.md) before generating or editing any visual asset via Higgsfield MCP (`https://mcp.higgsfield.ai/mcp`) or `@higgsfield/cli`:

1. **Brief & Shotlist First (0 Credits):** Complete [`docs/BRIEF.md`](./docs/BRIEF.md) and [`DESIGN.md`](./DESIGN.md) (brand HEX colors, fonts, aspect ratios, shotlist) before spending any credits.
2. **Explicit Credit Approval:** Present the planned shotlist and estimated credit cost to the user and wait for explicit approval before invoking Higgsfield generation tools.
3. **Low-Res First, Single-Object Edits:** Generate initial concepts at `1K` or `2K` (`PNG`/`WEBP` with `Background: Transparent` for cutouts, or `SVG` for vectors). Use Nano Banana 3 single-object edits for refinements instead of regenerating full scenes. Only upscale approved winners to `4K`/`8K` or animate them into video.
4. **Reproducible Asset Manifest:** Record every generated asset in [`assets/manifest.json`](./assets/manifest.json) (slot, model, prompt, references, format, resolution, credits, target file).

## 3. UI & Design System Rules

- **Design Source of Truth & 3-Stage UI Gate:** Follow [`DESIGN.md`](./DESIGN.md) and the Design-Dial-coupled 3-stage workflow (Inventory First -> Scoped Pattern Lookup `<= 1` signature interaction per interactive section -> Strict Theme Normalization) in [`.agents/skills/site-ui/SKILL.md`](./.agents/skills/site-ui/SKILL.md). Define all colors and typography through `--site-*` CSS custom properties in [`src/styles/tokens.css`](./src/styles/tokens.css) mapped into Tailwind v4 `@theme inline`.
- **Zero Raw Colors or Default Palettes Outside Tokens:** Never use default Tailwind color palettes (`slate-*`..`rose-*`, `white`, `black`) or scatter raw `#hex`, `rgb()`, `hsl()`, or `oklch()` literals across components; add semantic tokens to `tokens.css` and `DESIGN.md` instead (enforced by `npm run verify:tokens`).
- **Reduced Motion, Lazy Islands & Accessibility:** Honor `prefers-reduced-motion: reduce`, code-split heavy off-default React 19 views via `React.lazy()` with static fallbacks, and maintain WCAG 2.1 AA contrast, semantic landmarks, and keyboard navigation.

## 4. Delivery Workflow (Branch, PR, Green CI)

Never commit or push directly to `main` (except initial repository bootstrap) and never use `--no-verify` or force-push:

1. Create a focused `<type>/<slug>` branch from up-to-date `main`.
2. Implement changes within the boundaries above, update [`memory/PROJECT_STATE.md`](./memory/PROJECT_STATE.md) and [`memory/MILESTONES.md`](./memory/MILESTONES.md) when applicable, and prepend the next sequential `[BB-XXX]` entry to [`memory/BLACKBOX.md`](./memory/BLACKBOX.md).
3. Run all verification gates sequentially until every command exits `0`:
   - `npm run format:check`
   - `npm run typecheck`
   - `npm run build`
   - `npm run verify:skills`
   - `npm run verify:lexicon`
   - `npm run verify:tokens`
   - `npm run verify:audit`
   - `npm run ui:verify` (Playwright `1440px` + `390px` screenshots + light/dark `axe-core` WCAG 2.1 AA on discovered routes)
4. Push branch, open PR against `main`, wait for green GitHub Actions CI, merge via `gh pr merge --merge --delete-branch`, and verify `main` CI turns green.

## 5. On-Demand Skill Routing

Skills live canonically in [`.agents/skills/`](./.agents/skills/) and are pinned in [`skills-lock.json`](./skills-lock.json):

| Task Domain                                  | Skill                                           |
| :------------------------------------------- | :---------------------------------------------- |
| New client brand kickoff & launch readiness  | `.agents/skills/site-kickoff/SKILL.md`          |
| Higgsfield / Nano Banana 3 asset pipeline    | `.agents/skills/higgsfield-web-assets/SKILL.md` |
| Layout, tokens, motion, responsive UI        | `.agents/skills/site-ui/SKILL.md`               |
| Client website copy & `Sie`/`Du` consistency | `.agents/skills/site-copy-de/SKILL.md`          |
| Technical SEO, Schema.org JSON-LD, GEO & CRO | `.agents/skills/site-seo-cro/SKILL.md`          |

## 6. Final Report (Mandatory)

Emit a complete German final report as the final chat block of **every** task (including read-only, STOP, or failed runs) following [`docs/REPORT_TEMPLATE.md`](./docs/REPORT_TEMPLATE.md), and save it to gitignored `test-results/reports/YYYY-MM-DD-HHMM-<short-name>.md`. Never claim a test, screenshot, or `axe` check passed unless executed in this run with recorded output.
