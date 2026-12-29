# Abschlussbericht-Vorlage (`docs/REPORT_TEMPLATE.md`)

Save every run's final report to gitignored `test-results/reports/YYYY-MM-DD-HHMM-<short-name>.md` and print the exact same German summary at the end of the chat reply. Replace all placeholders with factual values (`unbekannt` if unknown).

```markdown
# Abschlussbericht: <Kurztitel>

- **Datum:** YYYY-MM-DD HH:MM
- **Branch / PR:** <branch> / <#PR oder entfällt>
- **Status:** erfolgreich | teilweise | fehlgeschlagen | STOP

## 1. Umgesetzte Aenderungen

- <Datei/Bereich>: <Was geaendert wurde>

## 2. Higgsfield & Assets (Credit-Protokoll)

- **Generierte / geaenderte Assets:** <Anzahl oder keine>
- **Verbrauchte Credits:** <Zahl oder 0>
- **Manifest aktualisiert (`assets/manifest.json`):** ja | entfällt

## 3. Verifikation & Gates

- `npm run format:check`: bestanden | fehlgeschlagen | uebersprungen (<Grund>)
- `npm run typecheck`: bestanden | fehlgeschlagen | uebersprungen (<Grund>)
- `npm run build`: bestanden | fehlgeschlagen | uebersprungen (<Grund>)
- `node verify-governance.mjs`: bestanden | fehlgeschlagen | uebersprungen (<Grund>)
- `npm run verify:lexicon`: bestanden | fehlgeschlagen | uebersprungen (<Grund>)
- `npm run verify:tokens`: bestanden | fehlgeschlagen | uebersprungen (<Grund>)
- `npm run verify:audit`: bestanden | fehlgeschlagen | uebersprungen (<Grund>)
- **Playwright Screenshots (`1440px` & `390px`):** bestanden (<Pfad>) | fehlgeschlagen | uebersprungen (<Umgebung>: <Grund>)
- **axe-core WCAG 2.1 AA:** bestanden (0 Findings) | fehlgeschlagen | uebersprungen (<Umgebung>: <Grund>)
- **Visuelle Pruefung:** bestanden | offen (<Grund>)

## 4. Offene Punkte / Naechste Schritte

- <Offene Punkte oder "Keine">

## 5. Gespeicherter Bericht

- `test-results/reports/YYYY-MM-DD-HHMM-<short-name>.md`
```
