---
name: site-kickoff
description: Client brand onboarding and launch-readiness workflow for turning the Stand-0 Blueprint-Website template into a customized Pure-Blood client site.
license: MIT
invocation: user
---
# Client Site Kickoff (`site-kickoff`)

Use this user-invoked workflow when initializing a fresh clone of `Blueprint-Website` for a specific client.

## Workflow

1. Run environment diagnostics:
   ```sh
   blood pkg fetch
   blood run ssn.init.main -- --stack blood
   blood run ssn.init.main -- --doctor
   ```
2. Generate typed starter metadata (`src/data/site_data.blood`, `src/data/faq_data.blood`) and reset `memory/*.md`:
   ```sh
   blood run ssn.site.kickoff.main -- --name "Client GmbH" --domain "https://client.de" --register Sie
   ```
3. Complete `docs/BRIEF.md`, update `DESIGN.md` and `src/styles/tokens.blood` together, and align `UX.md` routes and flows.
4. Self-host client `.woff2` fonts in `public/fonts/` and update `self_hosted_fonts()` in `src/styles/tokens.blood` (never load external font CDNs).
5. Replace all starter placeholders and verify launch readiness:
   ```sh
   blood run ssn.site.check_launch.main
   blood check --all-errors
   blood lint
   blood run site.main
   blood run ssn.verify.main
   blood run ssn.site.verify_tokens.main
   blood test --all-reaching
   blood run ssn.site.ui_verify.main
   ```
