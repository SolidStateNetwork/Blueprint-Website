---
name: site-copy-de
description: German end-user website copy rules enforcing Sie/Du consistency, clear B2B/B2C tone, and anti-AI-slop phrasing.
---

# German Website Copy Rules (`site-copy-de`)

Load this skill whenever writing or editing German user-facing website copy in `src/pages/` or `src/components/`.

1. **Single Address Register:** Check `docs/BRIEF.md` and `src/config/site.ts` (`addressRegister: "Sie" | "Du"`). Never mix `Sie` and `Du` on the same site. Legal pages (`/impressum`, `/datenschutz`) always use formal `Sie`.
2. **No Generic AI Slop:** Avoid empty filler phrases ("In der heutigen digitalen Welt", "revolutionaer", "nahtlos", "auf das naechste Level heben", forced three-item slogan lists, and decorative emojis).
3. **Concrete, Verifiable Claims:** State concrete outcomes, numbers, or processes backed by the client brief. Keep headlines crisp and scannable; use verb-first CTAs ("Projekt anfragen", "Demo ansehen", "Termin vereinbaren").
4. **German Formatting:** Use `de-DE` formatting for dates (`16.12.2026`), currency (`1.250 EUR`), and phone numbers.
