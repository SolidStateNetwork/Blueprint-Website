---
name: site-kickoff
description: "Brand onboarding workflow for turning a freshly cloned Blueprint: Website repository into a distinct client site before building sections or generating assets."
license: MIT
invocation: user
---

# Client Brand Kickoff & Anti-Clone Workflow (`site-kickoff`)

Load this skill when initializing a newly cloned repository from `Blueprint: Website`, completing `docs/BRIEF.md`, defining brand tokens in `DESIGN.md` and `src/styles/tokens.css`, or preparing a site for production launch.

## 1. Brief Before Build (Zero Credits, Zero Premature Code)

1. Inspect `docs/BRIEF.md`, `DESIGN.md`, and `src/data/site.json`.
2. If client details are missing, gather the essentials concisely:
   - Brand/company name, domain, target audience, and primary conversion goal.
   - German salutation register (`Sie` or `Du`) and tone of voice.
   - Brand colors, typography preferences, or 1-3 visual reference sites/screenshots.
3. Record decisions in `docs/BRIEF.md` before writing custom sections or invoking Higgsfield.

## 2. Break the Template Look (`DESIGN.md` & `src/styles/tokens.css`)

1. **Calibrate the Design Dial (`DESIGN.md`):** Adjust `ENERGY`, `RHYTHM`, and `MOTION` (`1-5`) to fit the client's domain.
2. **Define Semantic `--site-*` Tokens (`src/styles/tokens.css`):**
   - Set custom canvas, surface, border, ink, and accent tokens in `:root` and `.surface-invert` / `[data-theme="dark"]`, and document their exact HEX codes in `DESIGN.md`.
   - Verify WCAG 2.1 AA contrast (`>= 4.5:1` for body/muted ink; `>= 3:1` for accent/UI controls) in both light and dark modes via `./ssn ui-verify`.
3. **Self-Hosted Typography (`public/fonts/`):** Place local `.woff2` font files in `public/fonts/` and declare `@font-face` rules in `src/styles/tokens.css`. Never link external font CDNs.

## 3. Single-Source Configuration Sync

Bootstrap project metadata, local git hooks, `robots.txt`, and monogram `favicon.svg` in one command:

```sh
./ssn kickoff --name "Client Name" --domain "https://client.tld" --register Sie
```

Then refine remaining fields in `src/data/site.json` (`tagline`, `default_description`, `cta_label`, `navigation`, and full `legal` address/VAT details) and `src/data/faq.json`.

## 4. Bespoke Section Architecture & Pre-Launch Gate

- Structure pages around the client's real value proposition, proof, process, and conversion action under `src/pages/*.blood` and `src/components/*.blood`.
- Load `.agents/skills/site-seo-cro/SKILL.md` for cookie-free CRO section ordering, metadata budgets, and `schema_nodes` JSON-LD.
- Populate the shotlist in `docs/BRIEF.md` with locked brand HEX codes and request explicit credit approval before generating assets (load `higgsfield-web-assets`).
- Before production handover, run `./ssn check-launch`, `./ssn verify-all`, and `./ssn ui-verify` so zero unreplaced `[...]` placeholders or `example.com` references remain.
