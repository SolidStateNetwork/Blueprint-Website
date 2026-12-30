---
name: site-seo-cro
description: "Static-first technical SEO, Schema.org JSON-LD, local/DACH search, AI-search (GEO/AEO), and cookie-free conversion architecture for Blueprint: Website projects."
license: MIT
---

# Static SEO, Structured Data & Cookie-Free CRO (`site-seo-cro`)

Load this skill when structuring landing or service page conversion flow, writing `<title>`, `description`, or OpenGraph metadata, adding `schema_nodes` JSON-LD on `base_layout.blood`, optimizing DACH local/B2B search visibility, or preparing pages for AI answer engines (GEO/AEO).

## 1. Scope & Rule Precedence

- **Precedence:** `AGENTS.md` > `docs/BRIEF.md` > `site-seo-cro`.
- Pair with `.agents/skills/site-copy-de/SKILL.md` for German end-user phrasing, umlauts, and strict `Sie`/`Du` consistency.
- Keep all metadata and schemas 100% compatible with pure-Blood `v0.0.28` static builds (`site.main` -> `dist/`) and zero-cookie DSGVO defaults.

## 2. Cookie-Free DACH Conversion Architecture (CRO)

- **Zero-Tracker Invariant:** Never inject analytics trackers, ad pixels, session replays, or cookie banners by default. Optimize conversion through message clarity, fast LCP, verifiable proof, and low-friction inquiry (`contact_section.blood`).
- **Above-the-Fold 5-Second Test (`1440px` & `390px`):**
  1. Single `<h1>` stating the specific offer and target audience.
  2. Concise `1-2` sentence subheadline explaining the concrete outcome or differentiator.
  3. One verb-first primary CTA (`cta_label` -> `cta_href`).
  4. Optional secondary anchor link or factual proof strip grounded in `docs/BRIEF.md`.
- **6-Part Page Conversion Arc:** Hero -> Proof & Credentials -> Problem-to-Outcome Services -> Collaboration Process -> Objection Handling (`faq_section.blood` + `src/data/faq_data.blood`) -> Frictionless Inquiry (`contact_section.blood`).

## 3. On-Page Technical SEO & Metadata Hygiene (`base_layout.blood`)

- Write a unique `<title>` (`50-60` chars rendered, including `| Brand`) and `description` (`130-155` chars) on every indexable route.
- Maintain exactly one `<h1>` per route and sequential heading hierarchy (`h1` -> `h2` -> `h3`).
- Use lowercase kebab-case URL slugs and anchor IDs with ASCII umlaut transliteration (`ae`, `oe`, `ue`, `ss`).
- Keep `/impressum`, `/datenschutz`, and `/404` marked `noindex: true` so `src/main.blood` excludes them from `dist/sitemap.xml`.
- Keep every indexable route reachable within `<= 2` clicks from `/` using descriptive anchor text.

## 4. Schema.org JSON-LD `@graph` Patterns (`schema_nodes`)

`base_layout.blood` automatically emits `Organization` (`${domain}/#organization`) and `WebSite` (`${domain}/#website`) on indexable pages, and `faq_section.blood` emits `FAQPage`. Never duplicate those nodes manually. Pass route-specific `LocalBusiness`, `Service`, or `BreadcrumbList` nodes via `schema_nodes`. Never emit fabricated `AggregateRating` or `Review` markup.

## 5. AI Search & Answer Engine Readiness (GEO / AEO)

- Express core entity facts in semantic HTML (`<section>`, `<dl>`, `<table>`, `<details>`).
- Open major `<h2>` sections and `src/data/faq_data.blood` answers with a direct `1-2` sentence factual summary.
- When requested in `docs/BRIEF.md`, add `public/llms.txt` listing canonical pages, core capabilities, and public contact URLs.
