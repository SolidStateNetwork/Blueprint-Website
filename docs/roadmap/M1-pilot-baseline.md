# Roadmap pilot brief and baseline

Status: discovery evidence, not a client brief. The real client onboarding template at `docs/BRIEF.md` remains untouched.

## Pilot concept

- **Type:** fictional independent organisational-development adviser serving Berlin-area mid-sized organisations.
- **Primary action:** request an initial conversation.
- **Audience:** owners, managing directors, and leadership teams facing an organisational change they need to make workable in day-to-day operations.
- **Offer:** a structured first conversation to clarify the situation and determine whether a scoped advisory engagement is suitable. This is a demo proposition, not a claim about a real adviser.
- **Likely objections to answer:** “Will this become a generic workshop?”, “How much disruption will it cause?”, “How do we know the work is useful?”, and “Will the adviser leave us dependent?”
- **Potential differentiators to validate before production:** work with the organisation's actual context; link leadership decisions to team-level practice; define a bounded engagement and an explicit handover. These are hypotheses for the demo, not verified claims.
- **Proof:** none supplied. Do not publish client names, testimonials, metrics, logos, or outcome claims. Demonstrate the process instead and label the page as a fictional reference demo.
- **Assets and rights:** no client-owned or licensed photography supplied. Use only original, locally created diagrams/illustrations or explicitly licensed assets with recorded attribution. No stock asset is approved yet.
- **Language and tone:** German, `Sie`; calm, specific, direct, and evidence-conscious. Avoid transformation clichés, unsupported promises, and generic “future” imagery.

## Existing implementation baseline

- **Routes:** `/`, `/impressum/`, `/datenschutz/`, and `/404.html` output. Generated from `src/main.blood` and `src/pages/{index,impressum,datenschutz,not_found}.blood`.
- **Native HTTP checks:** `200` for `/`, `/impressum/`, `/datenschutz/`, and `/404.html`; `404` for `/missing` (served through the custom not-found document).
- **Page metadata:** all pages use the shared base layout. `/404` is `noindex`; home and legal routes have their existing canonical/description metadata. The 404 title and copy are generic German “Seite nicht gefunden” text.
- **Assets:** one generated content-hashed CSS file under `dist/_blood/`; self-hosted Inter and JetBrains Mono `.woff2` files; favicon, `robots.txt`, `sitemap.xml`, and hosting `_headers`. Build output contains four static route documents and no required executable browser runtime.
- **Screenshots:** baseline captured by the repository UI verifier at 1440px and 390px, light and dark, for the four routes. Ignored artifacts: `test-results/shots/{home,impressum,datenschutz,404}-{desktop-1440,mobile-390}.png`.
- **Technical baseline:** the unmodified site built successfully; the existing UI verifier passed all routes at both viewports in light and dark, with loopback airgap and caliper checks. This is a technical baseline, not a positive design review.

## Reference review

Reviewed for information hierarchy and conversion patterns only; no visual system or copy should be replicated.

1. [CCFO Berlin](https://ccfo.berlin/) — separates an organisational position from service areas and case studies. Useful principle: give proof and services distinct jobs; do not treat service-card repetition as proof.
2. [Changellence](https://changellence.com/) — makes the practitioner visible and states a clear point of view early. Useful principle: a human adviser needs a credible, rights-cleared portrait or another deliberate human signal; do not substitute generic abstract imagery.
3. [MESH Berlin](https://www.meshberlin.com/) — names audiences/sectors and groups services before a direct contact path. Useful principle: make “who this is for” scannable before asking for contact.
4. [Agiliana](https://agiliana.de/) — frames the offer around situations and decisions rather than a flat list of capabilities. Useful principle: explain what the visitor can clarify or decide next, without claiming outcomes that have not been proven.

These observations are directional notes, not endorsements or evidence that a reference site is accessible, compliant, or effective.
