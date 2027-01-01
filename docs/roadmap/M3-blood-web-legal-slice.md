# M3 isolated route and homepage slice

Status: shared head/shell, legal pages, and the homepage with FAQ/contact sections are migrated only inside `experiments/blood-web-404/`. The active `src/` renderer and production `dist/` path are unchanged.

## Blood view modules

- `src/components/pilot_shell.blood` owns the shared `web.Head` construction, header, native `<details>` mobile navigation with inline SVG, and footer. Pages use `pilot_add_page` to apply consistent title, canonical, robots, icon, social, and stylesheet metadata.
- `src/pages/pilot_not_found.blood` retains the existing `/404.html` Tier 0 route and uses the shared shell.
- `src/pages/pilot_legal.blood` ports the existing Impressum and Datenschutz content and legal placeholder data to `web.View`. Routes are `/impressum/index.html` and `/datenschutz/index.html`, with canonical paths `/impressum` and `/datenschutz`.
- `src/pages/pilot_home.blood` ports the homepage, service cards, about section, FAQ, and email contact path with the existing CSS classes. FAQ structured data is emitted as JSON-LD; there is no interactive form or executable browser code.
- `src/main.blood` registers all four routes in the isolated site build.

## Evidence from this run (2027-01-01)

- Installed the official Blood v0.0.28 Linux ARM64 archive into ignored `test-results/roadmap-check/toolchain/`; verified SHA-256 `657610f36a2c0b04148a651f2f1308f58ef304e11f2991a4b7e0ad2207db1bce`. `blood --version` reported `blood 0.0.28 (#cfa97bf2, store vintage #b6a0044a)`.
- Root `blood pkg fetch`: 12 verified dependencies; `git diff --exit-code package.lock`: passed. Root `blood check --all-errors` and `blood lint`: passed (0 lint findings). A fresh active HTML baseline was built in ignored test results.
- Pilot `blood check --all-errors`, `blood lint` (0 findings), and `blood build blueprint_pilot.main`: passed. Fresh report: `/404.html` 3242 B, `/impressum/index.html` 3754 B, `/datenschutz/index.html` 4423 B, `/` 7819 B; all Tier 0 static, `runtime=none (0B)`, 0 JS and 0 WASM.
- Added an isolated `/escape-probe` build mode and adversarial values for title, description, text, and an attribute. Generated HTML escapes `<`, `>`, `&`, quotes, and apostrophes; `grep -o '<script'` counted zero. CI now checks the exact escaped strings.
- Added the active `noindex, follow` value to pilot routes and aligned the FAQ wrapper and legal callout/divider structure. The pilot head suppresses automatic social output and emits the active description and Open Graph/social fields explicitly. The document title remains on `web.Head`'s escaped title path; the hostile-title probe confirms markup is escaped, not interpreted. JSON-LD is emitted as two scripts matching the active `Organization`/`WebSite` graph and separate `FAQPage` node.
- A semantic HTML comparison against a freshly built active output normalized attribute order and stylesheet hashes, parsed JSON-LD as JSON, and compared head metadata, title, body tree/text, and JSON-LD for all four routes. Result: `index.html`, `404.html`, `impressum/index.html`, and `datenschutz/index.html` all report `head-meta=True title=True body=True jsonld=True`; final line `ALL_ROUTES_SEMANTIC_PARITY=True`. CI checks the script count and absence of extra Twitter title/description tags.
- Native server built locally and probed: `/`, `/404.html`, `/impressum`, `/datenschutz`, and `/assets/site.608a3af29795.css` returned `200`; `/missing` returned `404`.
- With `blood run` staging blocked by `errno 13`, the seven governance/UI entrypoints were each built with `blood build` and their output binaries invoked directly. Governance, token, strict seam, routing, strict dependency/CI security, strict worktree-board, and strict UX checks passed. `blood test --all-reaching` passed earlier in this run (44/44).
- Verified the official Blood Browser v0.1.12 ARM64 archive against upstream `SHA256SUMS` (`8280d911ca4b123d770bdae730066028b949377da358ce9e8a40d217397af449`); the UI gate passed all four routes at 1440px/390px, light/dark, caliper and loopback airgap.
- `git diff --check`: passed. `docker` is not installed in this environment; no Docker delivery claim is made.

## Limits and next step

This is not production cutover approval. Semantic route/head/body/JSON-LD parity for the four migrated routes is verified locally and encoded as a CI comparison. GitHub Actions run `53210295995` passed for commit `563cefc`, including both Docker delivery variants, the fingerprinted CSS immutable header, the unversioned CSS negative check, and the full workflow gates. The current optional-component assessment and starter guard changes are not part of that CI run and still need a new run. Local Docker delivery remains unverified. Actual hosting-provider behavior is unverified, and no provider has been selected in `docs/BRIEF.md`. Contact behavior has focused tests in the active renderer, but configured-component parity in the pilot remains open; media parity and real browser request/activation behavior for the consent map remain open. The root renderer remains active; do not cut over until every delivery and repository gate passes.
