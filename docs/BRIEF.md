# Project Brief (`docs/BRIEF.md`)

Complete this brief **before** generating any Higgsfield assets or writing page copy.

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
- **Fonts (Self-Hosted):** `Inter` + `JetBrains Mono` _(replace local `.woff2` files in `public/fonts/` and `@font-face` rules in `src/styles/tokens.css`)_

## 4. Sitemap & Pages

- `/` — Landing page (Hero, Proof/Benefits, Profile, FAQ, Contact CTA)
- `/impressum` — Legal notice (§ 5 DDG)
- `/datenschutz` — Privacy policy (DSGVO)
- `/404` — Custom error page

## 5. Higgsfield / Nano Banana 3 Shotlist (Approval Required Before Generation)

| Slot ID       | Purpose                  | Model         | Format & Background | Resolution | Reference Images     | Est. Credits | Status             |
| :------------ | :----------------------- | :------------ | :------------------ | :--------- | :------------------- | :----------- | :----------------- |
| `hero-bg`     | Hero background scene    | Nano Banana 3 | WEBP, solid         | `2K`       | `none`               | `1.75`       | `pending-approval` |
| `hero-cutout` | Hero main product cutout | Nano Banana 3 | PNG, Transparent    | `2K`       | `client-product.png` | `1.75`       | `pending-approval` |

## 6. Hosting & Handover Target

- [ ] Hosted on SolidStateNetwork infrastructure (`Dockerfile` + Traefik)
- [ ] Self-hosted by client (`dist/` static upload or client Docker — see `docs/HANDOVER.md`)
