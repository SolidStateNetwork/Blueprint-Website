---
name: site-copy-de
description: "German end-user website copy rules enforcing Sie/Du consistency, clear B2B/B2C tone, legal page hygiene, and anti-AI-slop phrasing."
license: MIT
---

# German Website Copy Rules (`site-copy-de`)

Load this skill whenever writing or editing German user-facing website copy, navigation labels, CTAs, form messages, SEO metadata, or legal starter pages in `src/`. Do not apply to repository documentation, code comments, or git commits (those stay 100% English per `AGENTS.md`).

## 1. Strict Salutation Register (`Sie` vs. `Du`)

- Check `docs/BRIEF.md` and `src/data/site_data.blood` (`address_register: "Sie" | "Du"`).
- Never mix formal `Sie`/`Ihr` and informal `Du`/`Dein` on the same site across headlines, body copy, CTAs, or form validation messages.
- Exception: Statutory legal pages (`/impressum`, `/datenschutz`) always use formal `Sie`.

## 2. Anti-AI-Slop German Prose

- **Cut Empty Hype & Filler:** Avoid generic AI clichés (_"In der heutigen digitalen Welt"_, _"revolutionär"_, _"nahtlos"_, _"maßgeschneiderte Lösungen auf höchstem Niveau"_, _"auf das nächste Level heben"_, _"ganzheitlich"_ without concrete substance).
- **Natural Punctuation & Rhythm:** Avoid em-dash inflation, mechanical three-word slogan fragments (_"Schnell. Sicher. Modern."_), and decorative emojis in headings, buttons, or paragraphs.
- **Honest Claims Only:** State concrete deliverables, process steps, turnaround times, or outcomes backed by `docs/BRIEF.md`. Never fabricate customer quotes, certifications, or numbers.

## 3. Scannable Hierarchy & Verb-First CTAs

- Write specific headlines that communicate what the business offers and for whom within one glance.
- Keep paragraphs concise (`2-4` sentences) and front-load key information.
- Use clear, action-specific CTAs (_"Termin vereinbaren"_, _"Projekt anfragen"_, _"Leistungen ansehen"_) rather than vague labels (_"Mehr erfahren"_, _"Hier klicken"_, _"Absenden"_).

## 4. German Typography, Formatting & Legal Pages

- Use real German umlauts and sharp s (`ä`, `ö`, `ü`, `ß`) in all end-user copy (reserve `ae`/`oe`/`ue` strictly for URL slugs and anchor IDs like `#ueber-uns`).
- Format dates (`17.12.2026`), thousands separators (`1.250`), and currency (`1.250 €` or `1.250 EUR`) according to `de-DE` conventions.
- Keep `/impressum` (§ 5 DDG) and `/datenschutz` (DSGVO) factual, free of marketing copy, and wired to `src/data/site_data.blood` (`legal`) so `blood run ssn.site.check_launch.main` can verify placeholder replacement before go-live.
