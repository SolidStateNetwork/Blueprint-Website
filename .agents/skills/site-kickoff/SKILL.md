---
name: site-kickoff
description: "Brand onboarding workflow for turning a freshly cloned Blueprint: Website repository into a distinct client site before building sections or generating assets."
license: MIT
invocation: user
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

### 2.1 DACH Industry Archetypes & Self-Hosted Font Pairings

When a client does not supply an existing brand manual, select and adapt the closest archetype below instead of shipping starter `#0057d9` and default `Inter`. Record final HEX values in `DESIGN.md` and `src/styles/tokens.css`, verify WCAG 2.1 AA contrast (`>= 4.5:1` body ink, `>= 3:1` accent vs. accent-ink), and install the listed self-hosted font packages via `npm install`:

| DACH Industry Archetype                                | Dial (`E/R/M`) | Light Direction (`bg` / `ink` / `accent` / `accent-ink`)                                  | Self-Hosted Font Pairing (`@fontsource*`)                                                          | Structural Direction                                                                   |
| :----------------------------------------------------- | :------------- | :---------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------- |
| Craft, Construction & Building Tech (`Handwerk & Bau`) | `2 / 2 / 1`    | `#f7f5f0` / `#18181b` / `#9a3412` / `#ffffff`                                             | `@fontsource-variable/plus-jakarta-sans` + `@fontsource/jetbrains-mono`                            | Authentic project stages & regional proof; zero SaaS terminal frames                   |
| Law, Tax & Audit (`Kanzlei & Steuerberatung`)          | `1 / 2 / 1`    | `#faf9f6` / `#14181f` / `#1e3a5f` / `#ffffff`                                             | `@fontsource-variable/source-serif-4` + `@fontsource-variable/inter`                               | Restrained editorial grid, credentials & clear mandate intake; zero flashy badges      |
| Industrial & Engineering (`Industrie & Maschinenbau`)  | `2 / 3 / 2`    | `#f4f5f6` / `#111315` / `#0f4c81` / `#ffffff`                                             | `@fontsource/ibm-plex-sans` + `@fontsource/ibm-plex-mono`                                          | Structured technical specs, tabular metrics & CAD/cutout stages                        |
| Medical, Dental & Therapy (`Praxis & Gesundheit`)      | `1 / 2 / 1`    | `#f6f9f8` / `#16201e` / `#0f5c5c` / `#ffffff`                                             | `@fontsource-variable/dm-sans` + `@fontsource-variable/inter`                                      | Calm mineral surfaces, immediate hours/location/contact clarity, zero scroll hijacking |
| SaaS, AI & Technical Platforms                         | `4 / 3 / 4`    | `#f8fafc` / `#0f172a` / `#3730a3` / `#ffffff` (plus `.surface-invert` `#0c0e12` showcase) | `@fontsource-variable/space-grotesk` + `@fontsource-variable/inter` + `@fontsource/jetbrains-mono` | Interactive React 19 showcase (`<= 1` signature mechanic per section)                  |
| Architecture, Interior & Design Studio                 | `2 / 4 / 2`    | `#f6f4ef` / `#141413` / `#5c4033` / `#ffffff`                                             | `@fontsource-variable/playfair-display` + `@fontsource-variable/work-sans`                         | Asymmetric editorial rhythm, generous whitespace, large `MediaStage` photography       |
| Hospitality, Gastronomy & Artisanal Retail             | `3 / 3 / 2`    | `#f9f5ee` / `#1c1613` / `#6b1d2f` / `#ffffff`                                             | `@fontsource-variable/fraunces` + `@fontsource-variable/work-sans`                                 | Warm atmospheric imagery, direct reservation/location access (`ConsentEmbed` for maps) |
| B2B Consulting & Specialized Agencies                  | `3 / 3 / 2`    | `#f8f8f6` / `#141416` / `#115e59` / `#ffffff`                                             | `@fontsource-variable/manrope` + `@fontsource/jetbrains-mono`                                      | Outcome-led case structure, clear 3-step engagement model, direct partner CTA          |

## 3. Single-Source Configuration Sync

Bootstrap project metadata, local git hooks, and clean `[BB-001]` project memory in one command:

```bash
npm run kickoff -- --name "Client Name" --domain "https://client.tld" --register Sie
```

Then refine the remaining fields in `src/config/site.ts` (`tagline`, `defaultDescription`, optional `ogImage`, `ctaLabel`, `navigation` kept at `<= 5` items plus primary CTA, and full `legal` address/VAT details).

## 4. Bespoke Section Architecture, Content Layer & Optional Bilingual (`DE`/`EN`) Setup

- Structure pages around the client's real value proposition, proof, process, and conversion action instead of keeping generic placeholder cards.
- Load `.agents/skills/site-seo-cro/SKILL.md` for cookie-free CRO section ordering, metadata budgets, GEO/AEO entity structure, and page-specific `LocalBusiness` / `Service` `schemaNodes` on `BaseLayout.astro`.
- Store structured, repeatable entries (such as FAQs, services, or case studies) in typed Astro Content Collections (`src/content.config.ts`, e.g. `src/data/faq.json`).
- When a client requests a bilingual `DE` + `EN` site, place English routes under `src/pages/en/` and pass `locale="en-US"` plus `alternates={[{ hrefLang: "de", href: "/" }, { hrefLang: "en", href: "/en" }]}` to `BaseLayout.astro` (and `locale="en-US"` to `FaqSection.astro`).
- Populate the shotlist in `docs/BRIEF.md` with the locked brand HEX codes and request explicit credit approval before generating assets (load `higgsfield-web-assets`).
- Before production handover, run `npm run check:launch` alongside `npm run verify:all` and `npm run ui:verify` to guarantee zero unreplaced `[...]` placeholders or `example.com` references remain.
