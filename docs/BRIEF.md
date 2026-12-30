# Project Brief (`docs/BRIEF.md`)

Complete this brief **before** customizing brand tokens or writing final client copy.

## 1. Client & Goal

- **Client / Project Name:** `[Client Name]`
- **Production Domain:** `https://example.com`
- **Primary Conversion Goal:** `[e.g., Book discovery call / Request quote / Product launch]`
- **Target Audience:** `[e.g., German B2B decision makers / Local craft clients]`

## 2. Language & Salutation Register

- **Primary Language:** `de-DE` (optional secondary: `none` | `en-US`)
- **German Address Register:** `Sie` _(or `Du` — enforce consistently across every page)_
- **Tone of Voice:** `[e.g., direct, factual, trustworthy, zero hype]`

## 3. Brand Palette & Typography

- **Background HEX:** `#fafafa`
- **Primary Ink HEX:** `#121212`
- **Primary Accent HEX:** `#0057d9`
- **Fonts (Self-Hosted):** `Inter` + `JetBrains Mono` _(replace local `.woff2` files in `public/fonts/` and `self_hosted_fonts()` in `src/styles/tokens.blood`)_

## 4. Sitemap & Pages

- `/` — Landing page (Hero, Services, Profile, FAQ, Contact CTA)
- `/impressum` — Legal notice (§ 5 DDG)
- `/datenschutz` — Privacy policy (DSGVO)
- `/404` — Custom error page

## 5. Hosting & Handover Target

- [ ] Hosted via Pure-Blood container (`Dockerfile` running `/app/site-server`)
- [ ] Self-hosted by client (`dist/` static upload — see `docs/HANDOVER.md`)
