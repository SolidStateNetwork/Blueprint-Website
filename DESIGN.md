# DESIGN.md - Visual System & Token Contract

Single source of truth for visual tokens, perceptual OKLCH 5-tier surfaces, fluid typography, motion curves, and responsive breakpoints. Update this file and [`src/styles/tokens.blood`](./src/styles/tokens.blood) together before editing layouts. Contrast ratios are mathematically verified at build and verify time via Blood's first-party `ui.tokens` (`caps: []`, IEC 61966-2-1 sRGB cutoff `0.04045`).

## 1. Design Dial

- **ENERGY:** `2 / 5` (confident editorial clarity; adjust per client brief in `docs/BRIEF.md`)
- **RHYTHM:** `2 / 5` (generous whitespace, clean responsive CSS Grid, scannable hierarchy)
- **MOTION:** `2 / 5` (purposeful `motion.Ease.snap()` transitions only; full `prefers-reduced-motion: reduce` fallback)

## 2. Perceptual OKLCH 5-Tier Surface Ladder & Color Tokens (`src/styles/tokens.blood`)

Neutral surfaces share a single hue (`h ≈ 255°`) spaced by uniform perceptual lightness steps (`ΔL ≈ 0.025–0.03`, modeled after `pkg/ui/tokens/theme.blood`). Status hues (`success`, `warning`, `danger`) are sRGB-gamut-clamped so every active ink clears WCAG 2.1 AA (`>= 4.5:1`) against **all 6** surface slots (`sunken`, `base`/`bg`, `surface`, `raised`/`surface-muted`, `overlay`, `selected`).

| Tier / Token               | Alias                | Light Default          | Inverted / Dark (`[data-theme="dark"]`) | Role                                              |
| :------------------------- | :------------------- | :--------------------- | :-------------------------------------- | :------------------------------------------------ |
| `--site-surface-sunken`    | —                    | `#f4f6fa`              | `#090c10`                               | Recessed code/showcase wells (`L ≈ 0.97 / 0.15`)  |
| `--site-surface-base`      | `--site-bg`          | `#fafbfd`              | `#0f1217`                               | Page or section canvas (`L ≈ 0.99 / 0.18`)        |
| `--site-surface`           | —                    | `#ffffff`              | `#161a20`                               | Primary card, header, footer surface              |
| `--site-surface-raised`    | `--site-surface-muted` | `#eef2f7`            | `#1e232a`                               | Secondary surface & subtle elevated band          |
| `--site-surface-overlay`   | —                    | `#ffffff`              | `#1e232a`                               | Menus, drawers, popover containers                |
| `--site-surface-selected`  | —                    | `#e3eaf3`              | `#252b33`                               | Selected/active row or chip surface               |
| `--site-ink`               | —                    | `#12161c`              | `#e4e8ee`                               | Primary body and heading text (`>= 11:1`)         |
| `--site-ink-muted`         | —                    | `#49505a`              | `#9ea4ae`                               | Secondary copy and metadata (`>= 5.6:1`)          |
| `--site-border`            | —                    | `#d8dfe9`              | `#2c333d`                               | Subtle 1px decorative dividers and card borders   |
| `--site-border-strong`     | —                    | `#5c6470`              | `#7c8594`                               | Interactive inputs/triggers (`>= 3.8:1` SC 1.4.11)|
| `--site-accent`            | —                    | `#0052cc`              | `#7ab0ff`                               | Primary CTA and active highlight (`>= 5.6:1`)     |
| `--site-accent-ink`        | —                    | `#ffffff`              | `#090c10`                               | Text on `--site-accent` (`6.82:1` / `8.85:1`)     |
| `--site-accent-soft`       | —                    | `#eaf2ff`              | `#152542`                               | Subtle active tint surface                        |
| `--site-success`           | —                    | `#166534`              | `#7ccd8e`                               | Positive status and confirmation (`>= 5.8:1`)     |
| `--site-warning`           | —                    | `#7c4a03`              | `#e0ae57`                               | Advisory amber, gamut-clamped (`>= 5.9:1`)        |
| `--site-danger`            | —                    | `#991b1b`              | `#fb9890`                               | Validation error and alert (`>= 6.1:1`)           |
| `--site-overlay`           | —                    | `rgb(18 22 28 / 0.55)` | `rgb(0 0 0 / 0.72)`                     | Modal, drawer, and backdrop scrim                 |
| `--site-focus`             | —                    | `#0052cc`              | `#7ab0ff`                               | `:focus-visible` outline ring (`>= 3.8:1`)        |

## 3. Typography & Fluid Display Scale (100% Self-Hosted)

- **UI / Display:** `Inter` (self-hosted `.woff2` under `public/fonts/`, weights `400`, `500`, `600`, `700`)
- **Technical / Labels:** `JetBrains Mono` (self-hosted `.woff2` under `public/fonts/`, weights `400`, `500`)
- **Fluid Display Classes (`src/styles/site_styles.blood`):**
  - `.text-fluid-hero` (`--site-text-hero: clamp(2rem, 1.35rem + 2.8vw, 3.5rem)`, line-height `1.12`)
  - `.text-fluid-section` (`--site-text-section: clamp(1.5rem, 1.25rem + 1.1vw, 2.125rem)`, line-height `1.2`)
- **Zero External Font CDNs:** Replace `.woff2` files under `public/fonts/` and update `self_hosted_fonts()` in `src/styles/tokens.blood` when a client specifies custom brand fonts.

## 4. Motion, Geometry Caliper & Radii

- **Motion Tokens (`pkg/motion`):** `--site-ease-snap: cubic-bezier(0.16, 1, 0.3, 1)` (`motion.Ease.snap()`), `--site-motion-fast: 150ms`, `--site-motion-settle: 240ms`.
- **Corner Radius Tokens:** `--site-radius-sm: 0.375rem`, `--site-radius-md: 0.75rem`, `--site-radius-lg: 1.25rem`.
- **Concentric Radius Rule:** Nested rounded elements satisfy `r_inner = max(0, r_outer - padding)` (`<= 2.5px` drift in `ui_caliper_js.blood`).
- **Hover Layout Invariance:** `:hover`, `:focus`, `:focus-visible`, and `:active` selectors never modify box geometry (`width`, `height`, `padding*`, `margin*`, `border-width`, `font-size`, `font-weight`), enforced by `validate_stylesheet`.
- **Pill Padding & Row Alignment:** Horizontal button padding stays symmetric (`<= 3px` delta); centered single-line flex rows align within `<= 3.5px`.

## 5. Breakpoints & Verification Viewports

- **Minimum Width:** `320px` (zero horizontal overflow)
- **Mobile:** `390px` (mandatory `blood-browser v0.1.12` capture width via `blood run ssn.site.ui_verify.main`, `>= 44x44px` tap targets)
- **Tablet:** `768px` (`min-width: 48rem`)
- **Desktop:** `1440px` (mandatory `blood-browser v0.1.12` capture width, `>= 24x24px` target floor)
