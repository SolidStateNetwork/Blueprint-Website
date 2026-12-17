# Blueprint: Website

Production-ready GitHub template repository for building fast, DSGVO-compliant client websites with **Astro 7**, **React 19 islands**, **Tailwind CSS v4**, **self-hosted fonts**, and a credit-guarded **Higgsfield / Nano Banana 3** visual asset pipeline.

## Why This Template Exists

- **Static-first client handover:** `npm run build` outputs pure static HTML/CSS/JS into `dist/` — deployable to shared hosting (Strato, IONOS, All-Inkl, Hetzner), Cloudflare Pages, or the included unprivileged Nginx `Dockerfile` behind Traefik.
- **DSGVO baseline out of the box:** Self-hosted fonts via `@fontsource/*` (zero Google Fonts CDN calls), zero default tracking cookies, plus ready-to-fill `/impressum`, `/datenschutz`, and `/404` routes.
- **Controlled Higgsfield & Nano Banana 3 pipeline:** Enforces brief-first planning (`docs/BRIEF.md`), explicit credit approval before generation, low-res concept checks before 4K/8K upscales, and full provenance logging in `assets/manifest.json`.
- **SolidStateNetwork governance & QA:** `AGENTS.md`, `DESIGN.md`, `memory/BLACKBOX.md`, `.githooks/pre-commit` secret shield, `skills-lock.json` integrity check, and Playwright (`1440px` + `390px`) + `axe-core` WCAG 2.1 AA verification.

## Quick Start (New Client Website)

1. Click **Use this template** on GitHub to create a new client repository.
2. Clone the new repository, install dependencies, and initialize client metadata + local git hooks:
   ```bash
   npm ci
   npm run kickoff -- --name "Company Name" --domain "https://company.de" --register Sie
   ```
3. Complete [`docs/BRIEF.md`](./docs/BRIEF.md), [`DESIGN.md`](./DESIGN.md), [`src/styles/tokens.css`](./src/styles/tokens.css), and remaining legal fields in [`src/config/site.ts`](./src/config/site.ts).
4. Start local development:
   ```bash
   npm run dev
   ```
5. Run all quality gates before opening a PR (and `npm run check:launch` before client go-live):
   ```bash
   npm run verify:all
   npm run ui:verify
   ```

## Repository Structure

| Path                                               | Purpose                                                                        |
| :------------------------------------------------- | :----------------------------------------------------------------------------- |
| [`AGENTS.md`](./AGENTS.md)                         | Authoritative AI governance, credit guardrails, and PR workflow                |
| [`DESIGN.md`](./DESIGN.md)                         | Design dial, `--site-*` token contract, and typography rules                   |
| [`docs/BRIEF.md`](./docs/BRIEF.md)                 | Client brief, `Sie`/`Du` register, and Higgsfield shotlist                     |
| [`docs/HANDOVER.md`](./docs/HANDOVER.md)           | Deployment guide for shared hosting, static cloud, and Docker/Traefik          |
| [`docs/ENVIRONMENTS.md`](./docs/ENVIRONMENTS.md)   | Local/Cloud VM setup, Higgsfield MCP/CLI auth, and Playwright                  |
| [`assets/manifest.json`](./assets/manifest.json)   | Reproducible log of generated Higgsfield / Nano Banana 3 assets                |
| [`src/components/`](./src/components/)             | Primitives (`ConsentEmbed`, `ContactSection`, `FaqSection`, `MediaStage`)      |
| [`src/content.config.ts`](./src/content.config.ts) | Astro 7 Content Layer Zod schemas (`src/data/faq.json` with `FAQPage` JSON-LD) |
| [`.agents/skills/`](./.agents/skills/)             | Canonical on-demand skills pinned in [`skills-lock.json`](./skills-lock.json)  |
| [`memory/`](./memory/)                             | `PROJECT_STATE.md`, `BLACKBOX.md` (`[BB-XXX]`), and `MILESTONES.md`            |
| [`Dockerfile`](./Dockerfile)                       | Unprivileged Nginx container serving `dist/` on port `8080` (`/healthz`)       |
