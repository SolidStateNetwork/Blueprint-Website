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

- `./ssn check` (`blood check --all-errors`): bestanden | fehlgeschlagen | uebersprungen (<Grund>)
- `./ssn lint` (`blood lint`): bestanden | fehlgeschlagen | uebersprungen (<Grund>)
- `./ssn test` (`blood test --all-reaching`): bestanden | fehlgeschlagen | uebersprungen (<Grund>)
- `./ssn build`: bestanden | fehlgeschlagen | uebersprungen (<Grund>)
- `./ssn verify-governance`: bestanden | fehlgeschlagen | uebersprungen (<Grund>)
- `./ssn verify-lexicon`: bestanden | fehlgeschlagen | uebersprungen (<Grund>)
- `./ssn verify-tokens`: bestanden | fehlgeschlagen | uebersprungen (<Grund>)
- `./ssn arch-seam-audit --strict`: bestanden | fehlgeschlagen | uebersprungen (<Grund>)
- `./ssn audit-deps-ci --strict`: bestanden | fehlgeschlagen | uebersprungen (<Grund>)
- `./ssn validate-ux UX.md --strict`: bestanden | fehlgeschlagen | uebersprungen (<Grund>)
- `./ssn ui-verify` (Headless Chrome CDP `1440px` & `390px`, Light/Dark WCAG 2.1 AA): bestanden (<Pfad>) | fehlgeschlagen | uebersprungen (<Grund>)
- **Visuelle Pruefung:** bestanden | offen (<Grund>)

## 4. Offene Punkte / Naechste Schritte

- <Offene Punkte oder "Keine">

## 5. Gespeicherter Bericht

- `test-results/reports/YYYY-MM-DD-HHMM-<short-name>.md`
```
