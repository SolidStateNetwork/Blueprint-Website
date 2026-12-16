---
name: site-ui
description: Authoritative UI, design-token, responsive layout, and reduced-motion rules for Blueprint: Website projects.
---

# Site UI & Design Token Rules

Follow `AGENTS.md` and `DESIGN.md` before editing any `.astro`, `.tsx`, or `.css` file.

1. **Token-Driven Tailwind v4:** Use semantic `--site-*` tokens mapped in `src/styles/tokens.css` (`bg-site-bg`, `bg-site-surface`, `text-site-ink`, `text-site-ink-muted`, `border-site-border`, `bg-site-accent`). Do not introduce raw hex values inside components.
2. **Static First, React Islands Only When Needed:** Keep static sections in `.astro` files (0 KB client JS). Use React 19 `.tsx` components with `client:visible` or `client:load` only for interactive controls, calculators, or layered showcases.
3. **DSGVO Font & Media Hygiene:** Never link to Google Fonts or external script CDNs. Use `@fontsource/*` or local `public/fonts/*.woff2`. Provide explicit `width`, `height`, and meaningful `alt` text on all images.
4. **Responsive Mobile & Accessibility:**
   - Maintain WCAG 2.1 AA contrast (`>= 4.5:1` for body text, `>= 3:1` for large text/UI controls).
   - Keep visible `:focus-visible` rings, semantic landmarks (`header`, `nav`, `main`, `footer`), and a single `<h1>` per page.
   - Provide an accessible mobile navigation menu (`< 768px`), keep interactive touch targets `>= 44x44px` (`min-h-11`), and ensure `0px` horizontal overflow at `390px`.
   - Respect `prefers-reduced-motion: reduce` for every CSS transition, keyframe, and scroll animation.
5. **Verification:** Run `npm run verify:all` and `npm run ui:verify` (checking `1440px` desktop and `390px` mobile `isMobile`/`hasTouch` screenshots, `0px` horizontal overflow, viewport meta, `0` `pageerror`, and `0` `axe-core` violations).
