---
name: site-ui
description: Authoritative Pure-Blood UI, stylesheet AST, --site-* design-token, responsive mobile, and WCAG 2.1 AA accessibility rules for Blueprint-Website.
license: MIT
---
# Website UI & Token Engineering (`site-ui`)

Use this skill whenever editing layout components, `src/styles/css_ast.blood`, `src/styles/tokens.blood`, or `src/styles/site_styles.blood`.

## Core Rules

1. **Zero `.css` Files & Zero Raw Colors:** Define palette tokens exclusively in `src/styles/tokens.blood` (`light_palette()` and `dark_palette()`) and reference them everywhere else via `TOK_*` constants (`var(--site-*)`). Enforced by `blood run ssn.site.verify_tokens.main`.
2. **Zero Executable Inline JS:** Use native HTML5 semantics (`<details>`/`<summary>`, pure-CSS click-outside backdrop, native `POST` forms, `mailto:`/`tel:`, zero-JS 2-click `<details>` + named `<iframe>` consent embeds) and freestanding Pure-Blood `src/island.blood` when stateful client logic is required.
3. **Self-Hosted Typography:** Keep all `.woff2` files locally in `public/fonts/` and declare `@font-face` entries in `self_hosted_fonts()` (`src/styles/tokens.blood`).
4. **Responsive & Accessible:** Maintain zero horizontal overflow down to `320px`, `>= 44x44px` mobile tap targets, semantic landmarks (`header`, labeled `nav`, `main`, `footer`), `prefers-reduced-motion: reduce`, and WCAG 2.1 AA contrast (`>= 4.5:1` body, `>= 3.0:1` UI/large text).
5. **Verification:** Run `blood run site.main`, `blood run ssn.site.verify_tokens.main`, and `blood run ssn.site.ui_verify.main` (`blood-browser v0.1.12`).
