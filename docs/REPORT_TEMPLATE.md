# Abschlussbericht-Vorlage (`docs/REPORT_TEMPLATE.md`)

Save every run's final report to gitignored `test-results/reports/YYYY-MM-DD-HHMM-<short-name>.md` and print the exact same German summary at the end of the chat reply. Replace all placeholders with factual values (`unbekannt` if unknown).

```markdown
# Abschlussbericht: <Kurztitel>

- **Datum:** YYYY-MM-DD HH:MM
- **Branch / PR:** <branch> / <#PR oder entfällt>
- **Status:** erfolgreich | teilweise | fehlgeschlagen | STOP

## 1. Umgesetzte Aenderungen

- <Datei/Bereich>: <Was geaendert wurde>

## 2. Verifikation & Gates

- `blood pkg fetch`: bestanden | fehlgeschlagen | uebersprungen (<Grund>)
- `blood check --all-errors`: bestanden | fehlgeschlagen | uebersprungen (<Grund>)
- `blood lint`: bestanden | fehlgeschlagen | uebersprungen (<Grund>)
- `blood run site.main`: bestanden | fehlgeschlagen | uebersprungen (<Grund>)
- `blood run ssn.verify.main`: bestanden | fehlgeschlagen | uebersprungen (<Grund>)
- `blood run ssn.site.verify_tokens.main`: bestanden | fehlgeschlagen | uebersprungen (<Grund>)
- `blood run ssn.dev.arch_seam_audit.main -- --strict`: bestanden | fehlgeschlagen | uebersprungen (<Grund>)
- `blood run ssn.dev.eval_routing.main`: bestanden | fehlgeschlagen | uebersprungen (<Grund>)
- `blood run ssn.security.audit_deps_ci.main -- --strict`: bestanden | fehlgeschlagen | uebersprungen (<Grund>)
- `blood run ssn.dev.worktree_board.main -- --board --strict`: bestanden | fehlgeschlagen | uebersprungen (<Grund>)
- `blood run ssn.ux.validate_ux.main -- UX.md --strict`: bestanden | fehlgeschlagen | uebersprungen (<Grund>)
- `blood test --all-reaching`: bestanden | fehlgeschlagen | uebersprungen (<Grund>)
- `blood run ssn.site.ui_verify.main` (`blood-browser v0.1.12`, `1440px` & `390px`, Light/Dark WCAG 2.1 AA): bestanden (<Pfad>) | fehlgeschlagen | uebersprungen (<Grund>)
- **Visuelle Pruefung:** bestanden | offen (<Grund>)

## 3. Offene Punkte / Naechste Schritte

- <Offene Punkte oder "Keine">

## 4. Gespeicherter Bericht

- `test-results/reports/YYYY-MM-DD-HHMM-<short-name>.md`
```
