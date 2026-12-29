# DESIGN.md - Visual System & Token Contract

Single source of truth for visual tokens, fluid typography, inverted/dark surfaces, motion, and responsive breakpoints. Update this file and [`src/styles/tokens.css`](./src/styles/tokens.css) together before generating Higgsfield assets or editing layouts.

## 1. Design Dial

- **ENERGY:** `2 / 5` (confident editorial clarity; adjust per client brief in `docs/BRIEF.md`)
- **RHYTHM:** `2 / 5` (generous whitespace, clean responsive CSS Grid, scannable hierarchy)
- **MOTION:** `2 / 5` (purposeful transitions only; full `prefers-reduced-motion: reduce` fallback)

## 2. Color Tokens (`src/styles/tokens.css`)

| Token                  | Light Default          | Inverted / Dark (`.surface-invert` / `[data-theme="dark"]`) | Role                                            |
| :--------------------- | :--------------------- | :---------------------------------------------------------- | :---------------------------------------------- |
| `--site-bg`            | `#fafafa`              | `#111113`                                                   | Page or section canvas background               |
| `--site-surface`       | `#ffffff`              | `#18181b`                                                   | Primary card, header, footer surface            |
| `--site-surface-muted` | `#f2f2f0`              | `#222226`                                                   | Secondary surface and showcase frame            |
| `--site-ink`           | `#121212`              | `#f4f4f5`                                                   | Primary body and heading text                   |
| `--site-ink-muted`     | `#52525b`              | `#a1a1aa`                                                   | Secondary copy and metadata (WCAG AA >= 4.5:1)  |
| `--site-border`        | `#e4e4e7`              | `#2e2e34`                                                   | Subtle 1px dividers and card borders            |
| `--site-accent`        | `#0057d9`              | `#60a5fa`                                                   | Primary CTA and active highlight (WCAG AA)      |
| `--site-accent-ink`    | `#ffffff`              | `#09090b`                                                   | High-contrast text on `--site-accent`           |
| `--site-accent-soft`   | `#eef5ff`              | `#172554`                                                   | Subtle active tint surface                      |
| `--site-success`       | `#15803d`              | `#4ade80`                                                   | Positive status and form confirmation (WCAG AA) |
| `--site-warning`       | `#b45309`              | `#fbbf24`                                                   | Advisory notice and warning feedback (WCAG AA)  |
| `--site-danger`        | `#b91c1c`              | `#f87171`                                                   | Validation error and alert feedback (WCAG AA)   |
| `--site-overlay`       | `rgb(18 18 18 / 0.55)` | `rgb(0 0 0 / 0.72)`                                         | Modal, drawer, and lightbox backdrop scrim      |

> **Nano Banana 3 Rule:** Always pass exact HEX codes from the target section's surface polarity (Light or `.surface-invert`) into Higgsfield prompts so visuals blend seamlessly.

## 3. Typography & Fluid Display Scale (100% Self-Hosted)

- **UI / Display:** `Inter` (self-hosted `.woff2` under `public/fonts/`, weights `400`, `500`, `600`, `700`)
- **Technical / Labels:** `JetBrains Mono` (self-hosted `.woff2` under `public/fonts/`, weights `400`, `500`)
- **Fluid Display Classes (`src/styles/site.css`):**
  - `.text-fluid-hero` (`--site-text-hero: clamp(2rem, 1.35rem + 2.8vw, 3.5rem)`, line-height `1.12`)
  - `.text-fluid-section` (`--site-text-section: clamp(1.5rem, 1.25rem + 1.1vw, 2.125rem)`, line-height `1.2`)
- **Zero External Font CDNs:** Replace `.woff2` files under `public/fonts/` and update `@font-face` rules in `src/styles/tokens.css` when a client specifies custom brand fonts.

## 4. Breakpoints & Verification Viewports

- **Mobile:** `390px` (mandatory Headless Chrome CDP capture width via `./ssn ui-verify`)
- **Tablet:** `768px` (`min-width: 48rem`)
- **Desktop:** `1440px` (mandatory Headless Chrome CDP capture width via `./ssn ui-verify`)
