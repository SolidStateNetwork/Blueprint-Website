---
name: site-ui
description: Authoritative Pure-Blood UI, stylesheet AST, --site-* design-token, responsive mobile, and WCAG 2.1 AA accessibility rules for Blueprint-Website.
license: MIT
---
# Website UI & Token Engineering (`site-ui`)

Use this skill whenever editing layout components, `src/components/ui_kit.blood`, `src/styles/css_ast.blood`, `src/styles/tokens.blood`, or `src/styles/site_styles.blood`.

## Core Rules

1. **Zero `.css` Files & Zero Raw Colors:** Define palette tokens exclusively in `src/styles/tokens.blood` (`light_palette()` and `dark_palette()`) using the perceptual OKLCH 5-tier surface ladder (`Sunken`, `Base`, `Raised`, `Overlay`, `Selected`) and sRGB-gamut-clamped status inks verified via `ui.tokens`. Reference them everywhere else via `TOK_*` constants (`var(--site-*)`). Enforced by `blood run ssn.site.verify_tokens.main`.
2. **Build-DSL Over String Concatenation (`docs/style.md` §6):** Write UI components as ordinary builder functions `(mut b: html.Buffer, options: @derive(Copy) Options, body: (mut html.Buffer) -> ())` reusing `src/components/ui_kit.blood` (`write_section`, `write_card`, `write_button_link`, `write_badge`, `write_callout`, `write_divider`). Emit JSON-LD exclusively via `html.Buffer.json_script("application/ld+json", ...)` with `@derive(std.Json)` structs.
3. **Capo.js `<head>` Order & Self-Hosted Fonts:** Keep `<meta charset>`, `<meta name="viewport">`, and `<title>` before `<link rel="stylesheet">` (tier 60), optional local `.woff2` preloads (tier 70), and SEO/social/JSON-LD tags (tier 100). Keep all `.woff2` files under `public/fonts/` and declare `@font-face` entries in `self_hosted_fonts()`.
4. **Preventive Layout-Caliper Rules:**
   - **Concentric radii:** nested rounded elements follow `r_inner = max(0, r_outer - padding)`.
   - **Symmetric pill padding & row alignment:** keep horizontal button/pill padding symmetric (`|padL - padR| <= 3px`) and inline flex-row siblings aligned within `<= 3.5px`.
   - **Zero `:hover` layout shifts:** never mutate `width`, `height`, `padding*`, `margin*`, `border-width`, `font-size`, or `font-weight` in `:hover`/`:focus`/`:active` selectors (enforced by `validate_stylesheet`).
   - **Non-text contrast & hit targets:** use `--site-border-strong` (`>= 3.0:1`) on form inputs and interactive triggers, keep mobile tap targets `>= 44x44px` (`>= 24x24px` desktop), and never place focusable controls inside `aria-hidden="true"` or `opacity <= 0.02` containers.
5. **Zero Executable Inline JS & DSGVO:** Use native HTML5 semantics (`<details>`/`<summary>`, pure-CSS click-outside backdrop, native `POST` forms, `mailto:`/`tel:`, zero-JS 2-click `<details>` + named `<iframe>` consent embeds) and freestanding Pure-Blood `src/island.blood` when stateful client logic is required.
6. **Verification:** Run `blood run site.main`, `blood run ssn.site.verify_tokens.main`, `blood test --all-reaching`, and `blood run ssn.site.ui_verify.main` (`blood-browser v0.1.12`).
