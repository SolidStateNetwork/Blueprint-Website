# GitHub Copilot Instructions

Read and obey [`../AGENTS.md`](../AGENTS.md) as the single source of truth for this repository.

1. Keep the repository **100% Pure Blood `v0.0.28`** (`workspace.blood`, `blood-lint.json`, `package.lock`); never add `.css`, `.sh`, `.js`, `.ts`, `.py`, `.rs`, `.go`, or `.conf` files.
2. Styles live in `src/styles/{css_ast,tokens,site_styles}.blood`; data lives in `src/data/{site_data,faq_data}.blood`.
3. Use `blood-browser v0.1.12` via `blood run ssn.site.ui_verify.main` for headless rendering and WCAG 2.1 AA audits.
4. Keep `.blood` modules `<= 300` lines, LF endings, explicit `caps:`/`needs`/`fails`, and zero raw colors outside `src/styles/tokens.blood`.
