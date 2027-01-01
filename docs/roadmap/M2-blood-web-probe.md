# Isolated `blood-web` `/404` probe

Status: isolated pilot gate passed; production cutover is still out of scope.

## Pin and compatibility

- **Blood toolchain:** `0.0.28` (`cfa97bf2`).
- **`blood-web` commit:** `084c6cf5882cea1a2658a3460142b5825f81a55e` (the commit whose README and lock use Blood `0.0.28`; later upstream commits have moved to `0.0.30`).
- **Tracked experiment:** `experiments/blood-web-404/` uses a package manifest with the full revision and a Blood-generated `package.lock`. `blood pkg fetch` verifies four packages. The active `src/package.blood` and root `package.lock` are unchanged.
- **Resolved package content hashes:** `web` `blake3:ebb52375b88a49e4564c5e7e5014e588dddf322ea4e18bf24931284cc13c1da3`, `web.build` `blake3:da0f13899cf7a438950ba63d62c99a98a7db0d35a533e86c652ce8af76d5a774`, and `web.runtime` `blake3:a79a8ee493a753a2eda016506ce4687e9c4b27881eb3a3562c57229b6dd5f256`.

## Probe result

- Built a separate `/404.html` from `experiments/blood-web-404/src/pages/pilot_not_found.blood` into `test-results/blood-web-404`; the active `site.main` and `dist/` build were not switched.
- The `/404` page now uses shared pilot builders from `experiments/blood-web-404/src/components/pilot_shell.blood`: metadata/head creation, desktop/mobile header, inline SVG menu icons, and legal footer. They are still experiment-only; the active `src/components/base_layout.blood` renderer has not been changed.
- The `/404` body and shared shell use `web.View` DSL builders; `web.Head` emits title, description, canonical, `noindex`, German language, stylesheet, favicon, and social metadata.
- Reused the existing generated CSS as an input asset. `blood-web` emitted it at `assets/site.608a3af29795.css` (hash derived by `blood-web`) and the HTML linked to it.
- Build report: `/404.html tier=0 (static)`, `js=0B`, `islands=0`, `runtime=none (0B)`.
- HTML checks: zero `<script>` tags and zero `.wasm` files; canonical `/404`, `noindex`, and hashed CSS file were checked.
- Reproducibility: rebuilt to the same clean output directory and compared SHA-256 manifests; every output file was unchanged.
- Native server: serving the isolated output with `site.server.main --dir ...` returned `200` for `/404.html` and the hashed CSS asset, and `404` for an unknown path.
- Static delivery: CI now checks ordinary root-relative HTML/assets, `_headers` caching for `/assets/*`, and the zero-runtime report. The exact CI step passed locally. No third-party deployment was made.

## Decision

The isolated pilot gate passes dependency resolution, Blood-rendered views, deterministic Tier 0 output, and native plus static artifact delivery checks. M3 can begin, but production cutover remains blocked until all routes/components are ported, route and metadata parity is proven, and the full repository gates pass. The latest `blood-web` commit is not compatible with the pinned compiler; use only the recorded `0.0.28` commit unless the project explicitly upgrades its compiler.
