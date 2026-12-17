---
name: site-kickoff
description: Brand onboarding workflow for turning a freshly cloned Blueprint: Website repository into a distinct client site before building sections or generating assets.
---

# Client Brand Kickoff & Anti-Clone Workflow (`site-kickoff`)

Load this skill when initializing a newly cloned repository from `Blueprint: Website`, completing `docs/BRIEF.md`, defining brand tokens in `DESIGN.md` and `src/styles/tokens.css`, or preparing a site for production launch. Do not load for isolated bug fixes on an already-branded project.

## 1. Brief Before Build (Zero Credits, Zero Premature Code)

1. Inspect `docs/BRIEF.md`, `DESIGN.md`, and `src/config/site.ts`.
2. If client details are missing, gather the essentials concisely:
   - Brand/company name, domain, target audience, and primary conversion goal.
   - German salutation register (`Sie` or `Du`) and tone of voice.
   - Brand colors, typography preferences, or 1-3 visual reference sites/screenshots.
3. Record decisions in `docs/BRIEF.md` before writing custom sections or invoking Higgsfield.

## 2. Break the Template Look (`DESIGN.md` & `src/styles/tokens.css`)

Every site built from this template must establish its own visual identity rather than shipping with the neutral starter blue (`#0057d9`) and 3-card placeholder layout:

1. **Calibrate the Design Dial (`DESIGN.md`):** Adjust `ENERGY`, `RHYTHM`, and `MOTION` (`1-5`) to fit the client's domain (e.g., restrained editorial clarity for legal/B2B vs. higher contrast and layered motion for product launches).
2. **Define Semantic `--site-*` Tokens (`src/styles/tokens.css`):**
   - Set custom canvas, surface, border, ink, and accent tokens in `:root` and document their exact HEX codes in `DESIGN.md`.
   - Verify WCAG 2.1 AA contrast (`>= 4.5:1` for `--site-ink` and `--site-ink-muted` on `--site-bg`/`--site-surface`; `>= 3:1` for `--site-accent` against `--site-accent-ink`).
3. **Self-Hosted Typography:** Replace or confirm local `@fontsource/*` / `@fontsource-variable/*` packages (or `public/fonts/*.woff2`) in `src/styles/tokens.css`. Never link external font CDNs.

## 3. Single-Source Configuration Sync

Bootstrap project metadata, local git hooks, and clean `[BB-001]` project memory in one command:

```bash
npm run kickoff -- --name "Client Name" --domain "https://client.tld" --register Sie
```

Then refine the remaining fields in `src/config/site.ts` (`tagline`, `defaultDescription`, optional `ogImage`, `ctaLabel`, `navigation` kept at `<= 5` items plus primary CTA, and full `legal` address/VAT details).

## 4. Bespoke Section Architecture, Content Layer & Optional Bilingual (`DE`/`EN`) Setup

- Structure pages around the client's real value proposition, proof, process, and conversion action instead of keeping generic placeholder cards.
- Store structured, repeatable entries (such as FAQs, services, or case studies) in typed Astro 5 Content Collections (`src/content.config.ts`, e.g. `src/data/faq.json`).
- When a client requests a bilingual `DE` + `EN` site, place English routes under `src/pages/en/` and pass `locale="en-US"` plus `alternates={[{ hrefLang: "de", href: "/" }, { hrefLang: "en", href: "/en" }]}` to `BaseLayout.astro` (and `locale="en-US"` to `FaqSection.astro`).
- Populate the shotlist in `docs/BRIEF.md` with the locked brand HEX codes and request explicit credit approval before generating assets (load `higgsfield-web-assets`).
- Before production handover, run `npm run check:launch` alongside `npm run verify:all` and `npm run ui:verify` to guarantee zero unreplaced `[...]` placeholders or `example.com` references remain.
