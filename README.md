# Blueprint: Website

Production-ready GitHub template repository for building fast, DSGVO-compliant client websites with **Astro 7**, **React 19 islands**, **Tailwind CSS v4**, **self-hosted fonts**, a credit-guarded **Higgsfield / Nano Banana 3** visual asset pipeline, and the zero-dependency **SolidStateNetwork Blueprint v3** governance layer.

## Why This Template Exists

- **Static-first client handover:** `npm run build` outputs pure static HTML/CSS/JS into `dist/` — deployable to shared hosting (Strato, IONOS, All-Inkl, Hetzner), Cloudflare Pages, or the included unprivileged Nginx `Dockerfile` behind Traefik.
- **DSGVO baseline out of the box:** Self-hosted fonts via `@fontsource/*` (zero Google Fonts CDN calls), zero default tracking cookies, plus ready-to-fill `/impressum`, `/datenschutz`, and `/404` routes.
- **Controlled Higgsfield & Nano Banana 3 pipeline:** Enforces brief-first planning (`docs/BRIEF.md`), explicit credit approval before generation, low-res concept checks before 4K/8K upscales, and full provenance logging in `assets/manifest.json`.
- **SSN Blueprint v3 governance & QA:** Zero-dependency `verify-governance.mjs`, `init-project.mjs` multi-harness compiler (`--stack ts` / `--doctor`), local `ssn-memory` stdio MCP, active `.agents/hooks.json` guardrails, 11 `ssn-*` subagents, 14 bundled skills (9 `ssn-*` + 5 website domain skills), `UX.md` v1, `DESIGN.md`, `.githooks/pre-commit`, and Playwright (`1440px` + `390px`) + `axe-core` WCAG 2.1 AA verification.

## Quick Start (New Client Website)

1. Click **Use this template** on GitHub to create a new client repository.
2. Clone the new repository, install dependencies (`--ignore-scripts`), initialize the TypeScript/Astro harness projections, and initialize client metadata + local git hooks:
   ```bash
   npm ci --ignore-scripts
   node init-project.mjs --stack ts
   node init-project.mjs --doctor
   npm run kickoff -- --name "Company Name" --domain "https://company.de" --register Sie
   ```
3. Complete [`docs/BRIEF.md`](./docs/BRIEF.md), [`UX.md`](./UX.md), [`DESIGN.md`](./DESIGN.md), [`src/styles/tokens.css`](./src/styles/tokens.css), and remaining legal fields in [`src/config/site.ts`](./src/config/site.ts).
4. Start local development:
   ```bash
   npm run dev
   ```
5. Run all quality gates before opening a PR (and `npm run check:launch` before client go-live):
   ```bash
   node verify-governance.mjs
   node --test tests/*.test.mjs
   npm run verify:all
   npm run ui:verify
   ```

## Repository Structure

| Path                                               | Purpose                                                                        |
| :------------------------------------------------- | :----------------------------------------------------------------------------- |
| [`AGENTS.md`](./AGENTS.md)                         | Authoritative AI governance, credit guardrails, Dev profile, and PR workflow   |
| [`UX.md`](./UX.md)                                 | 12-section starter UX specification, 4-state matrix, and responsive reflow     |
| [`DESIGN.md`](./DESIGN.md)                         | Design dial, `--site-*` token contract, and typography rules                   |
| [`docs/BRIEF.md`](./docs/BRIEF.md)                 | Client brief, `Sie`/`Du` register, and Higgsfield shotlist                     |
| [`docs/HANDOVER.md`](./docs/HANDOVER.md)           | Deployment guide for shared hosting, static cloud, and Docker/Traefik          |
| [`docs/ENVIRONMENTS.md`](./docs/ENVIRONMENTS.md)   | Local/Cloud VM setup, Higgsfield MCP/CLI auth, and Playwright                  |
| [`assets/manifest.json`](./assets/manifest.json)   | Reproducible log of generated Higgsfield / Nano Banana 3 assets                |
| [`init-project.mjs`](./init-project.mjs)           | Zero-dependency multi-harness compiler (`--stack ts`, `--doctor`)              |
| [`verify-governance.mjs`](./verify-governance.mjs) | Zero-dependency governance shield verifying skills, hooks, and repo hygiene    |
| [`.agents/skills/`](./.agents/skills/)             | 14 canonical skills (9 `ssn-*` core + 5 website domain skills)                 |
| [`.agents/agents/`](./.agents/agents/)             | 11 specialized `ssn-*` subagent definitions                                    |
| [`.agents/mcp/`](./.agents/mcp/)                   | Zero-dependency `ssn-memory` stdio MCP server                                  |
| [`src/components/`](./src/components/)             | Primitives (`ConsentEmbed`, `ContactSection`, `FaqSection`, `MediaStage`)      |
| [`src/content.config.ts`](./src/content.config.ts) | Astro 7 Content Layer Zod schemas (`src/data/faq.json` with `FAQPage` JSON-LD) |
| [`memory/`](./memory/)                             | `PROJECT_STATE.md`, `BLACKBOX.md` (`[BB-XXX]`), and `MILESTONES.md`            |
| [`Dockerfile`](./Dockerfile)                       | Unprivileged Nginx container serving `dist/` on port `8080` (`/healthz`)       |
