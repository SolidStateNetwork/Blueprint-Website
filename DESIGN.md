# DESIGN.md - Visual System & Token Contract

Single source of truth for visual tokens, typography, motion, and responsive breakpoints. Update this file and [`src/styles/tokens.css`](./src/styles/tokens.css) together before generating Higgsfield assets or editing layouts.

## 1. Design Dial

- **ENERGY:** `2 / 5` (confident editorial clarity; adjust per client brief in `docs/BRIEF.md`)
- **RHYTHM:** `2 / 5` (generous whitespace, clean 12-column grid, scannable hierarchy)
- **MOTION:** `2 / 5` (purposeful scroll/layer transitions only; full `prefers-reduced-motion: reduce` fallback)

## 2. Color Tokens (`src/styles/tokens.css`)

| Token                  | Default Value | Role                                                    |
| :--------------------- | :------------ | :------------------------------------------------------ |
| `--site-bg`            | `#fafafa`     | Page canvas background                                  |
| `--site-surface`       | `#ffffff`     | Primary card, header, footer surface                    |
| `--site-surface-muted` | `#f2f2f0`     | Secondary surface and showcase frame                    |
| `--site-ink`           | `#121212`     | Primary body and heading text                           |
| `--site-ink-muted`     | `#52525b`     | Secondary copy and metadata (WCAG AA on light surfaces) |
| `--site-border`        | `#e4e4e7`     | Subtle 1px dividers and card borders                    |
| `--site-accent`        | `#0057d9`     | Primary CTA and active highlight (WCAG AA)              |
| `--site-accent-ink`    | `#ffffff`     | High-contrast text on `--site-accent`                   |
| `--site-accent-soft`   | `#eef5ff`     | Subtle active tint surface                              |
| `--site-success`       | `#15803d`     | Positive status and form confirmation (WCAG AA)         |
| `--site-danger`        | `#b91c1c`     | Validation error and alert feedback (WCAG AA)           |

> **Nano Banana 3 Rule:** Always pass exact HEX codes from this table into Higgsfield image prompts so generated visuals blend seamlessly into the page background.

## 3. Typography (100% Self-Hosted)

- **UI / Display:** `Inter` (`@fontsource/inter`, weights `400`, `500`, `600`, `700`)
- **Technical / Labels:** `JetBrains Mono` (`@fontsource/jetbrains-mono`, weights `400`, `500`)
- **Zero External Font CDNs:** Replace packages via `@fontsource/*` or local `public/fonts/*.woff2` when a client specifies custom brand fonts.

## 4. Breakpoints & Verification Viewports

- **Mobile:** `390px` (mandatory Playwright + `axe-core` capture width)
- **Tablet:** `768px` (`md:`)
- **Desktop:** `1440px` (mandatory Playwright + `axe-core` capture width)
