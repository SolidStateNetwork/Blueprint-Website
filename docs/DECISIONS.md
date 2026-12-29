# Architecture Decision Records (`docs/DECISIONS.md`)

## ADR-001: Static Astro + React 19 Islands over Pure SPA

- **Date:** 2026-12-16 (updated 2026-12-17 to Astro 7)
- **Status:** Superseded by ADR-005
- **Context:** Initial template decision to deliver static HTML via Astro 7 and optional React 19 islands.
- **Decision:** Replaced by a 100% pure-Blood `v0.0.26` static site generator (`pkg/html`, `caps: []`).

## ADR-002: Tailwind CSS v4 Bound to Semantic `--site-*` Tokens

- **Date:** 2026-12-16
- **Status:** Superseded by ADR-005
- **Context:** Initial template mapped `--site-*` tokens into Tailwind v4.
- **Decision:** Preserved the canonical `--site-*` token architecture while compiling native CSS (`src/styles/tokens.css` + `src/styles/site.css`) with SHA-256 content hashing inside `site.main`.

## ADR-003: Self-Hosted Fonts & Zero-Cookie Default (DSGVO)

- **Date:** 2026-12-16
- **Status:** Accepted
- **Context:** German client websites face legal risk when loading external Google Fonts CDNs or unconsented third-party scripts.
- **Decision:** Bundle self-hosted Inter and JetBrains Mono `.woff2` files locally in `public/fonts/` with `@font-face` declarations in `src/styles/tokens.css` and ship `/impressum`, `/datenschutz`, and `/404` out of the box.
- **Consequences:** Zero external font requests and clean legal handover for every client project.

## ADR-004: Credit-Guarded Higgsfield / Nano Banana 3 Asset Pipeline

- **Date:** 2026-12-16
- **Status:** Accepted
- **Context:** Uncontrolled AI image/video generation wastes Higgsfield credits and produces inconsistent visuals.
- **Decision:** Require a completed shotlist in `docs/BRIEF.md`, explicit user approval before spending credits, low-res (`1K`/`2K`) verification before `4K`/`8K` upscale or video animation, and provenance logging in `assets/manifest.json`.
- **Consequences:** Predictable credit spend and reproducible single-object edits.

## ADR-005: 100% Pure-Blood v0.0.26 Architecture (`anomalyco/blood`)

- **Date:** 2026-12-29
- **Status:** Accepted
- **Context:** Eliminate multi-runtime fragmentation across Python, Rust, Go, TypeScript, Node, Astro, React, and Tailwind CSS so the entire website, governance layer, MCP memory server, and CDP verifier run in a single capability-checked Blood `v0.0.26` workspace.
- **Decision:**
  1. Static site engine (`src/package.blood`) uses official Blood `v0.0.26` `pkg/html` (`caps: []`) + `std.json` + native `--site-*` CSS + self-hosted `.woff2` fonts (`public/fonts/`). Experimental `blood-web` is excluded.
  2. All tooling (`tools/ssn_core`, `tools/ssn_cli`, `tools/ssn_mcp`, `tools/ssn_audit`) is written in pure Blood and invoked via the unified POSIX runner `./ssn`.
  3. Governance shields, multi-harness compiler (`--stack blood`), `ssn-memory` stdio MCP (`pkg/mcp` + `bsqlite`), and Headless Chrome CDP verifier (loopback HTTP + RFC 6455 WS) run natively without Node/npm, Playwright, or Python.
  4. Added `.agents/skills/blood-lang/` (15 total bundled skills) and `.agents/stacks/blood.md`.
- **Consequences:** Single SHA-256-verified toolchain (`v0.0.26`), strict capability ceilings in `workspace.blood`, deterministic static `dist/` output with `/_blood/site.<sha256-8>.css`, and zero legacy scripting dependencies.
