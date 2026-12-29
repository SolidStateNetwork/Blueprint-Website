---
title: "Blueprint: Website Starter UX Specification"
version: "1.0"
status: "approved"
---

# Blueprint: Website Starter UX Specification

This document defines the behavioral, structural, responsive, and accessibility UX contract for the four starter routes rendered by the pure-Blood `v0.0.26` static site generator (`site.main` using official `pkg/html`). Visual tokens, color values, and type families live exclusively in [`DESIGN.md`](./DESIGN.md) and [`src/styles/tokens.css`](./src/styles/tokens.css).

## 1. Product Scope & User Roles

The starter website serves as a static, DSGVO-compliant German-language landing and legal baseline designed to be cloned and customized per client via `docs/BRIEF.md`.

| Role                             | Description                                                               | Primary Goal                                                                         | Access Level                 |
| :------------------------------- | :------------------------------------------------------------------------ | :----------------------------------------------------------------------------------- | :--------------------------- |
| Anonymous Visitor                | Prospective client browsing on mobile or desktop                          | Understand offerings, read FAQ answers, and initiate contact                         | Public read-only             |
| Legal / Compliance Reviewer      | Visitor verifying statutory disclosures and privacy notices               | Inspect provider details, hosting notes, and data-subject rights                     | Public read-only             |
| Screen-Reader & Keyboard User    | Visitor navigating without a pointer or with assistive technology         | Reach main content, open mobile menu, expand FAQs, and submit inquiries via keyboard | Public read-only             |
| Client / Site Owner (Build-Time) | Maintainer configuring brand metadata, optional form endpoint, and assets | Replace starter placeholders before launch and pass automated checks                 | Build-time repository access |

Out of scope in the starter template: user authentication, persistent client-side accounts, tracking cookies, server-side rendering, payment flows, and automatic third-party embed loading without explicit click activation.

## 2. Information Architecture & Route Graph

The starter template exposes exactly four static HTML routes. In-page sections on the landing route use fragment anchors rather than additional routes.

| Route          | Source Module                  | Indexing Policy                   | Purpose                                                                                                                           |
| :------------- | :----------------------------- | :-------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------- |
| `/`            | `src/pages/index.blood`        | Indexable (included in sitemap)   | Primary landing page with hero, services (`#leistungen`), profile (`#ueber-uns`), FAQ (`#faq`), and contact (`#kontakt`) sections |
| `/impressum`   | `src/pages/impressum.blood`    | Non-indexable (`noindex, follow`) | Statutory legal notice template (§ 5 DDG)                                                                                         |
| `/datenschutz` | `src/pages/datenschutz.blood`  | Non-indexable (`noindex, follow`) | Statutory privacy policy template (DSGVO)                                                                                         |
| `/404`         | `src/pages/not_found.blood`    | Non-indexable (`noindex, follow`) | Custom fallback error page with return path to `/`                                                                                |

Navigation graph rules:

- Desktop and mobile primary navigation link to fragment sections on `/` (`#leistungen`, `#ueber-uns`, `#kontakt`) and the configured primary CTA target.
- Persistent footer links always expose `/impressum` and `/datenschutz`.
- The optional contact form privacy checkbox links directly to `/datenschutz`.
- The 2-click external content wrapper (`consent_embed.blood`) links to `/datenschutz` before loading any external frame.
- `/404` provides a single primary recovery link back to `/`.

## 3. Application Shell & Persistent Chrome

All four starter routes share `src/components/base_layout.blood`, providing predictable landmarks and navigation chrome:

1. **Skip Link:** Visually hidden link targeting `#main-content` that becomes visible at top-left on keyboard focus.
2. **Header Banner:**
   - Brand mark monogram and brand name linking to `/`.
   - Desktop navigation (`768px` and above): horizontal link group plus one primary CTA button.
   - Mobile navigation (below `768px`): zero-JS disclosure menu (`<details>` and `<summary>`) with menu open/close icon swap and a vertical panel of links plus CTA button. Selecting any link or pressing `Escape` closes the menu and restores focus to the trigger.
3. **Main Content Landmark (`<main id="main-content">`):** Flex-growing primary region filling the viewport height between header and footer.
4. **Footer:** Copyright notice plus legal links to `/impressum` and `/datenschutz`.

No persistent cookie banner, sticky chat bubble, popup modal, or floating promo bar exists in the starter shell.

## 4. Page Archetypes & Composition Rules

| Archetype                | Applies To                   | Vertical Band Rhythm & Composition                                                                                                                         |
| :----------------------- | :--------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Landing / Editorial Flow | `/`                          | Hero band (label, headline, intro lead, primary + secondary CTA) -> 3-column Services band -> About placeholder band -> Accordion FAQ band -> Contact band |
| Legal Document           | `/impressum`, `/datenschutz` | Narrow centered reading column (`.site-container-narrow`) with single `h1`, brief statutory status lead, and stacked `h2` subsections                      |
| Status / Error Recovery  | `/404`                       | Centered compact column (`.site-container-narrow`) displaying status code, clear heading, one-sentence explanation, and single return CTA                  |

Composition constraints:

- Every route renders exactly one `h1` heading and follows strict descending heading hierarchy (`h1` -> `h2` -> `h3`).
- Pages remain readable with zero client JavaScript; progressive enhancements (copy email, mobile menu Escape handling, consent embed click-to-load, optional form submission) use minimal inline vanilla handlers emitted by `base_layout.blood`.
- Third-party embeds must sit inside `consent_embed.blood` so initial page paint makes zero external requests.
- Media stages reserve intrinsic aspect ratios so late-decoded assets never cause layout shifts.

## 5. Primary User Flows

1. **Landing Discovery & Section Jump:**
   - Visitor lands on `/`.
   - Reads the hero value proposition and activates either the primary CTA (scrolling to `#kontakt`) or secondary CTA (scrolling to `#leistungen`).
   - Reviews the three highlight cards and optional profile content, then opens FAQ items in place.
2. **Direct Contact (Default Static Mode — No `form_endpoint`):**
   - Visitor navigates to `#kontakt` on `/`.
   - Clicks the mail link to open a local mail client, or clicks the copy-email button.
   - Clipboard feedback announces success or failure inline via a polite live region without shifting surrounding content.
3. **Form Inquiry (Configured Mode — `form_endpoint` Set):**
   - Visitor navigates to `#kontakt` on `/`.
   - Enters name, email, and message, reads the privacy link to `/datenschutz`, and ticks consent.
   - Submits the form; the submit button disables during transmission and displays sending status, followed by either a reset form with confirmation text or an inline error directing the user to direct email contact.
4. **Legal & Privacy Inspection:**
   - Visitor clicks the footer link to `/impressum` or `/datenschutz` from any route, reads statutory disclosures, and returns to `/` via the brand header link.
5. **Broken URL Recovery:**
   - Visitor hits an unknown path served with `/404`.
   - Sees the clear error message and activates the return button to navigate back to `/`.
6. **External Embed Activation (Optional `consent_embed.blood` Usage):**
   - Visitor sees a static placeholder card naming the external provider and linking to `/datenschutz`.
   - Clicking the explicit load button replaces the placeholder with a sandboxed iframe and moves keyboard focus to it.

## 6. 4-State View Matrix

Because all four routes are statically pre-rendered HTML documents, initial page paint is immediately populated without network spinners. Client-side interactive states apply to progressive enhancements such as the optional contact form, clipboard copy action, FAQ disclosure, and consent-gated embeds.

| Route          | loading                                                                                                                                                                                                                                                                   | empty                                                                                                                                                                                                  | error                                                                                                                                                                                                                                                 | populated                                                                                                                                                                     |
| :------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`            | Immediate static HTML paint with zero route skeleton; when `form_endpoint` is active, form submit switches the button label to sending state and disables duplicate submission; lazy images decode into reserved aspect slots; consent embeds remain inert until clicked. | If `form_endpoint` is omitted, the form panel is hidden cleanly and only the direct contact card renders; if the FAQ dataset contains zero items, the FAQ section renders nothing without an empty gap. | Failed form POST requests preserve typed input values and display an inline status error with direct email fallback; clipboard write failure shows an inline manual-copy notice; broken media URLs fail automated verification checks before release. | Full hero, three service cards, profile band, accessible FAQ disclosures, direct email card with copy action, optional contact form, and persistent header and footer chrome. |
| `/impressum`   | Immediate static HTML paint with zero asynchronous fetch or loading placeholder.                                                                                                                                                                                          | Starter template displays bracketed statutory placeholders before client customization; automated pre-launch verification blocks go-live while placeholders remain.                                    | No runtime data fetch exists; if the HTML document itself fails to load, browser or web server fallback serves `/404` or standard HTTP error handling.                                                                                                | Complete statutory notice layout with company identity, representative, phone, email link, and VAT ID fields wrapped in the persistent shell.                                 |
| `/datenschutz` | Immediate static HTML paint with zero asynchronous fetch or loading placeholder.                                                                                                                                                                                          | Statutory privacy copy is always present; no blank data container state occurs.                                                                                                                        | No runtime data fetch exists; missing sub-paths fall back to `/404`.                                                                                                                                                                                  | Structured DSGVO privacy sections covering controller identity, hosting logs, local font self-hosting, cookie-free defaults, and data-subject rights.                         |
| `/404`         | Immediate static HTML paint with zero client fetch or loading delay.                                                                                                                                                                                                      | Not applicable as a content list; renders concise fallback copy with no empty grid or broken cards.                                                                                                    | Represents the terminal missing-route error state itself, explaining that the URL does not exist or moved and pointing back to `/`.                                                                                                                   | Status code label, clear heading, one-sentence recovery explanation, and primary return link inside the persistent header and footer shell.                                   |

## 7. Layout Primitives & Spatial Grammar

- **Content Containers:** Standard page bands use `.site-container` (`max-width: 72rem`) with horizontal padding scaling from compact mobile gutters (`1rem`) to wider desktop gutters (`1.5rem`). Reading-heavy legal pages and the error view constrain line length via `.site-container-narrow` (`max-width: 48rem`).
- **Section Separation:** Adjacent bands alternate subtle surface polarity and crisp hairline top borders rather than heavy drop shadows.
- **Grid Structure:** Services reflow from a single stacked column on narrow screens to a balanced 3-column grid at tablet width and above. Contact layout switches from single-column stack to an asymmetric 12-column split (5-column direct contact card, 7-column form card) when a form endpoint is configured.
- **Interactive Sizing:** All clickable controls (navigation links, buttons, menu trigger, email copy button, FAQ triggers, privacy consent label, and footer links) enforce a minimum `44px` (`2.75rem`) hit target height and clear spacing between neighboring actions.
- **Visual Token Separation:** All color surfaces, semantic status tones, border intensities, typography scales, and motion timings are resolved solely through semantic CSS custom properties defined in [`DESIGN.md`](./DESIGN.md) and [`src/styles/tokens.css`](./src/styles/tokens.css). No literal color codes or font family declarations are authored in this UX specification.

## 8. Responsive Breakpoint Reflow

| Breakpoint                             | Layout & Navigation Behavior                                                                                                                                                                                                                  |
| :------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `320px` (Minimum Supported Width)      | Single-column flow across every section; zero horizontal scroll; header shows brand mark and mobile menu button only; buttons stack full-width where needed; long German compounds wrap gracefully without clipping.                          |
| `390px` (Mobile QA Target)             | Primary automated verification viewport with touch and mobile emulation enabled; verifies zero horizontal overflow, clean vertical rhythm, readable hero display scale, and `44px` touch targets on header, CTAs, FAQ rows, and footer links. |
| `768px` (`48rem` Tablet)               | Mobile disclosure menu collapses into horizontal desktop navigation plus CTA; services expand from 1 column to 3 columns; footer aligns copyright and legal links on a single horizontal row.                                                 |
| `1024px` (`64rem` Small Desktop)       | Contact section activates the 12-column split (5-column info card plus 7-column form card when configured); generous vertical band padding preserves editorial balance.                                                                       |
| `1280px+` (Desktop & Wide QA `1440px`) | Content stays centered within `.site-container` while section surfaces and hairline borders span edge-to-edge; primary desktop automated verification captures and audits the full rendered page height at `1440px`.                          |

## 9. Forms, Validation & Mutation Patterns

The starter template includes one optional mutation workflow in `src/components/contact_section.blood`, activated only when `form_endpoint` in `src/data/site.json` is configured:

- **Fields & HTML5 Constraints:** Name (`required`, `autocomplete="name"`), email (`type="email"`, `required`, `autocomplete="email"`), message (`textarea`, `required`, 4 rows), and explicit DSGVO privacy consent checkbox (`required`, linked to `/datenschutz`).
- **Bot Mitigation:** Visually hidden honeypot text input (`website_url`, `tabindex="-1"`, `aria-hidden="true"`, `autocomplete="off"`). Submissions with a non-empty honeypot value silently abort without issuing a network request.
- **Submission Lifecycle:** Native form submission is intercepted to send a `POST` request with `FormData` and `Accept: application/json`. While in flight, the submit button disables and switches text to the sending label to prevent duplicate mutations.
- **Success Handling:** On HTTP 2xx responses, inputs reset and a polite status message confirms delivery using the configured `Sie` or `Du` register.
- **Error Handling:** On network or non-2xx errors, user input remains intact, the submit button re-enables, and an inline error directs the visitor to use the displayed direct email address.
- **Clipboard Fallback:** Clicking the copy-email button uses `navigator.clipboard.writeText`; permission denial or unsupported contexts produce an inline failure hint instead of throwing an unhandled exception.

## 10. Feedback, Modals, Drawers & Notifications

- **Modals & Overlays:** The starter template uses zero blocking modals, popups, cookie banners, or toast stacks. Any future modal or lightbox introduced per client brief must use the semantic overlay token, trap focus, close on `Escape`, and restore focus to its trigger.
- **Drawers / Menus:** The mobile navigation menu behaves as a lightweight anchored dropdown panel inside `<details>` rather than a full-screen focus-trapping drawer, closing automatically on link click or `Escape`.
- **Inline Feedback:** All asynchronous and interactive feedback (clipboard copy confirmation or error, form submission confirmation or error) renders directly adjacent to the triggering control inside `role="status"` with `aria-live="polite"`.
- **Progressive Disclosure:** FAQ answers expand natively via `<details>` and `<summary>` without JavaScript dependency or jarring height jumps.
- **Motion Sensitivity:** Transitions remain subtle (`opacity` and `color` changes on hover/focus) and respect `prefers-reduced-motion: reduce`.

## 11. Keyboard Navigation & Accessibility Structure

- **Target Standard:** WCAG 2.1 Level AA across both light and dark surface polarities, audited automatically via Headless Chrome CDP (`./ssn ui-verify`) on every discovered route.
- **Skip Navigation:** First tabbable element on every page is the skip link targeting `#main-content`.
- **Landmarks & Labels:** Every page provides `<header>`, labeled `<nav>` regions (desktop primary, mobile primary, footer legal), `<main id="main-content">`, and `<footer>`. Decorative icons carry `aria-hidden="true"`.
- **Keyboard Operability:**
  - `Tab` / `Shift+Tab` traverse controls in DOM visual order with visible focus rings.
  - `Enter` / `Space` operate links, buttons, mobile menu `<summary>`, FAQ `<summary>`, and consent embed load buttons.
  - `Escape` closes the open mobile menu and returns focus to its `<summary>` trigger.
  - Activating `consent_embed.blood` creates a focusable sandboxed iframe with an explicit accessible `title` and shifts focus directly into the loaded frame.
- **Touch Targets & Contrast:** Interactive elements maintain minimum `44px` height, sufficient separation between adjacent targets, and `>= 4.5:1` text contrast across body, muted, accent, success, warning, and danger states.
- **Print Behavior:** `@media print` rules preserve readable ink-on-background output for legal and summary pages.

## 12. Open Risks, Telemetry & Verification Matrix

### Open Risks & Starter Caveats

| Risk                                                                                         | Mitigation                                                                                                                               |
| :------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------- |
| Bracketed client placeholders or starter FAQ answers accidentally ship to production         | Run `./ssn check-launch` before client go-live to block unreplaced placeholders and `Sie`/`Du` mismatches.                               |
| Client-provided form endpoint rejects `Accept: application/json` or blocks CORS              | Keep the direct email link and copy-email fallback permanently visible beside the form and verify endpoint behavior before launch.       |
| Third-party embeds added later bypass DSGVO consent and trigger external requests            | Wrap every external iframe in `consent_embed.blood` and rely on `./ssn ui-verify` zero-external-request firewall.                        |
| Unbounded client copy (long German compound words) causes mobile overflow at `320px`-`390px` | Apply wrapping utilities (`overflow-wrap: break-word` / `anywhere`) and verify `0px` horizontal overflow in `./ssn ui-verify`.           |
| Unapproved visual asset generation spends paid credits                                       | Require shotlist sign-off in `docs/BRIEF.md` and `assets/manifest.json` provenance before invoking Higgsfield tools.                     |

### Telemetry Policy

Zero analytics scripts, telemetry beacons, session replays, or tracking cookies ship by default. If a client explicitly requests privacy-friendly metrics, evaluate cookie-free server-side or self-hosted options and update `/datenschutz` before deployment.

### Verification Matrix

| Gate                    | Command                             | Scope & Pass Criteria                                                                                                                                          |
| :---------------------- | :---------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| UX Contract             | `./ssn validate-ux UX.md --strict`  | Valid YAML frontmatter, 12 ordered sections, complete 4-state matrix, strict route consistency, 0 warnings                                                     |
| Governance Shield       | `./ssn verify-governance`           | Pure-Blood governance, hooks, skills, budgets, and hygiene checks pass                                                                                         |
| Blood Tests             | `./ssn test`                        | `blood test --all-reaching` across `site`, `ssn_core`, `ssn_cli`, `ssn_mcp`, and `ssn_audit`                                                                   |
| Lexicon & DSGVO Hygiene | `./ssn verify-lexicon`              | Required files, LF endings, module budgets, manifest provenance, zero secrets, zero external font CDNs                                                         |
| Design Tokens           | `./ssn verify-tokens`               | Zero raw color literals outside `src/styles/tokens.css`                                                                                                        |
| Static Build & Check    | `./ssn check && ./ssn build`        | Zero Blood check errors, pure static `dist/` output with SHA-256 hashed CSS                                                                                    |
| Responsive & WCAG QA    | `./ssn ui-verify`                   | `1440px` and `390px` Headless Chrome CDP captures, `0px` overflow, zero external requests, zero broken assets or JS errors, 0 light/dark WCAG 2.1 AA findings |
| Pre-Launch Check        | `./ssn check-launch`                | Zero remaining client placeholders, valid non-default favicon, consistent German `Sie`/`Du` register                                                           |
