# Architecture Decision Records (`docs/DECISIONS.md`)

## ADR-001: 100% Pure-Blood v0.0.26 Workspace, Static Site Engine & Governance Tooling

- **Date:** 2026-12-29
- **Status:** Accepted
- **Context:** Client websites built from this template require deterministic static output, strict capability boundaries, fast self-hosting, and a single reproducible toolchain with zero multi-runtime sprawl.
- **Decision:** Build the entire repository in **Blood `v0.0.26`** (`anomalyco/blood`), SHA-256-locked in `package.lock`:
  1. Static website generator (`src/package.blood`, `site.main`) using official `pkg/html` (`caps: []`) and `std.json` (experimental external web packages excluded).
  2. Governance, CLI, memory MCP (`pkg/mcp` + `pkg/sql.sqlite` / `bsqlite`), and Headless Chrome CDP verification (`tools/ssn_{core,cli,mcp,audit}`) invoked via the unified POSIX runner `./ssn`.
- **Consequences:** Single SHA-256-verified toolchain, minimal `caps:` ceilings in `workspace.blood`, zero external runtimes, and deterministic static `dist/` builds suitable for shared hosting or unprivileged Nginx containers.

## ADR-002: Semantic `--site-*` CSS Token Contract & Content-Hashed Stylesheets

- **Date:** 2026-12-29
- **Status:** Accepted
- **Context:** Client websites require distinct brand identities without drifting into arbitrary raw color literals or unverified contrast ratios.
- **Decision:** Define all palette, surface polarity (light and `.surface-invert` / `[data-theme="dark"]`), typography, radius, and semantic status tokens in `DESIGN.md` and `src/styles/tokens.css`, consume them strictly via `var(--site-*)` in `src/styles/site.css` (enforced by `./ssn verify-tokens`), and emit SHA-256 content-hashed `/_blood/site.<sha256-8>.css`.
- **Consequences:** Rapid per-client theming, immutable long-term CSS caching, and automated prevention of raw color literals outside `src/styles/tokens.css`.

## ADR-003: Self-Hosted `.woff2` Fonts & Zero-Cookie Default (DSGVO)

- **Date:** 2026-12-29
- **Status:** Accepted
- **Context:** German client websites face legal risk when loading external font CDNs or unconsented third-party scripts and embeds.
- **Decision:** Self-host Inter and JetBrains Mono `.woff2` font files locally under `public/fonts/` with `@font-face` declarations in `src/styles/tokens.css`, gate external embeds behind 2-click `src/components/consent_embed.blood`, and ship `/impressum`, `/datenschutz`, and `/404` out of the box.
- **Consequences:** Zero external network requests on initial paint (enforced by `./ssn ui-verify`) and clean DSGVO baseline for every client project.

## ADR-004: Credit-Guarded Higgsfield / Nano Banana 3 Asset Pipeline

- **Date:** 2026-12-29
- **Status:** Accepted
- **Context:** Uncontrolled AI image/video generation wastes Higgsfield credits and produces inconsistent visuals.
- **Decision:** Require a completed shotlist in `docs/BRIEF.md`, explicit user approval before spending credits, low-res (`1K`/`2K`) verification before `4K`/`8K` upscale or video animation, and provenance logging in `assets/manifest.json` (verified by `./ssn verify-lexicon`).
- **Consequences:** Predictable credit spend and reproducible single-object edits.
