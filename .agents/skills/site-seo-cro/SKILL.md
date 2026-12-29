---
name: site-seo-cro
description: "Static-first technical SEO, Schema.org JSON-LD, local/DACH search, AI-search (GEO/AEO), and cookie-free conversion architecture for Blueprint: Website projects."
license: MIT
---

# Static SEO, Structured Data & Cookie-Free CRO (`site-seo-cro`)

Load this skill when structuring landing or service page conversion flow, writing `<title>`, `description`, or OpenGraph metadata, adding `schemaNodes` JSON-LD on `BaseLayout.astro`, optimizing DACH local/B2B search visibility, or preparing pages for AI answer engines (GEO/AEO).

## 1. Scope & Rule Precedence

- **Precedence:** `AGENTS.md` > `docs/BRIEF.md` > `site-seo-cro`.
- Pair with `.agents/skills/site-copy-de/SKILL.md` for German end-user phrasing, umlauts, and strict `Sie`/`Du` consistency.
- Keep all repository guidance, comments, and schemas 100% compatible with Astro 7 static builds (`output: "static"` -> `dist/`) and zero-cookie DSGVO defaults.

## 2. Cookie-Free DACH Conversion Architecture (CRO)

- **Zero-Tracker Invariant:** Never inject GA4, GTM, Meta/LinkedIn pixels, Hotjar, PostHog beacons, or cookie banners by default. Optimize conversion through message clarity, fast LCP, verifiable proof, and low-friction inquiry (`ContactSection.astro`).
- **Above-the-Fold 5-Second Test (`1440px` & `390px`):**
  1. Single `<h1>` stating the specific offer and target audience.
  2. Concise `1-2` sentence subheadline explaining the concrete outcome or differentiator.
  3. One verb-first primary CTA (`SITE_CONFIG.ctaLabel` -> `SITE_CONFIG.ctaHref`).
  4. Optional secondary anchor link or factual proof strip grounded in `docs/BRIEF.md`.
- **6-Part Page Conversion Arc:**
  1. **Hero:** Value proposition + `MediaStage.astro` (`priority={true}`).
  2. **Proof & Credentials:** Verifiable client facts from `docs/BRIEF.md` (certifications, years, regions, projects). Never invent logos, star ratings, or quotes.
  3. **Problem-to-Outcome Services:** Clear deliverables framed around client outcomes rather than feature dumps.
  4. **Collaboration Process:** `3-4` concrete steps with realistic turnaround expectations.
  5. **Objection Handling:** Pre-sales answers in `FaqSection.astro` backed by `src/data/faq.json`.
  6. **Frictionless Inquiry:** `ContactSection.astro` with minimal fields, direct email/phone fallback, and an honest response window.

## 3. On-Page Technical SEO & Metadata Hygiene (`BaseLayout.astro`)

- Write a unique `<title>` (`50-60` characters rendered, including `| Brand`) and `description` (`130-155` characters covering offer, region/audience, and CTA) on every indexable route.
- Maintain exactly one `<h1>` per route and sequential heading hierarchy (`h1` -> `h2` -> `h3`).
- Use clean lowercase kebab-case URL slugs and anchor IDs with ASCII umlaut transliteration (`ae`, `oe`, `ue`, `ss`).
- Keep statutory and error pages (`/impressum`, `/datenschutz`, `/404`) marked `noindex={true}` so `@astrojs/sitemap` automatically excludes them from `dist/sitemap-0.xml`.
- Keep every indexable route reachable within `<= 2` clicks from `/` using descriptive anchor text (never generic "click here" or "read more").
- On bilingual `DE`/`EN` sites, pass reciprocal `alternates` (`de`, `en`, and optional `x-default`) into `BaseLayout.astro` so every language variant references its counterpart cleanly.

## 4. Schema.org JSON-LD `@graph` Patterns (`schemaNodes`)

`BaseLayout.astro` automatically emits `Organization` (`${SITE_CONFIG.domain}/#organization`) and `WebSite` (`${SITE_CONFIG.domain}/#website`) on indexable pages, and `FaqSection.astro` emits `FAQPage`. Never duplicate those nodes manually.

Pass route-specific entities through `<BaseLayout schemaNodes={[...]} />`:

- **DACH Local, Craft, Medical & Legal Sites:** Use the most specific `LocalBusiness` subtype (`ProfessionalService`, `LegalService`, `MedicalClinic`, `HomeAndConstructionBusiness`, `Restaurant`) with:
  - `@id: "${SITE_CONFIG.domain}/#localbusiness"`
  - `parentOrganization: { "@id": "${SITE_CONFIG.domain}/#organization" }` (or merged organization identity fields)
  - `address` (`PostalAddress`) matching `/impressum` NAP data 1:1
  - `telephone`, `areaServed`, and factual `openingHoursSpecification` from `docs/BRIEF.md`
- **Dedicated Service & Nested Routes:**
  - Emit `Service` referencing `provider: { "@id": "${SITE_CONFIG.domain}/#organization" }`, concrete `serviceType`, and `areaServed`.
  - Emit `BreadcrumbList` with `itemListElement` entries using absolute URLs on `${SITE_CONFIG.domain}`.
- **Zero Fake Rich-Result Markup:** Never emit `AggregateRating` or `Review` nodes unless genuine, verifiable reviews are visibly rendered on the same page.

## 5. AI Search & Answer Engine Readiness (GEO / AEO)

- Express core entity facts (who, exact services, service area/city, qualifications, deliverables, and contact details) in semantic HTML (`<section>`, `<dl>`, `<table>`, `<details>`) rather than locking key text inside raster graphics or JS-only state.
- Open major `<h2>` sections and `src/data/faq.json` answers with a direct `1-2` sentence factual summary so classic featured snippets and AI search engines can cite accurate statements.
- **Optional `public/llms.txt`:** When requested in `docs/BRIEF.md` for B2B or technical offerings, add a concise plain-text index listing canonical pages, core capabilities, and public contact URLs. Keep it free of internal paths, secrets, or unreplaced `[...]` placeholders.
