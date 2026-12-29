---
name: ssn-canvas
description: "Offline loopback human review, annotation canvas, and zero-CDN interactive SVG architecture and PR-delta diagram renderer for plans, UX.md, DESIGN.md, and HTML mockups."
license: MIT
---

# SSN Offline Review, Annotation & Diagram Canvas

Launch a 100% offline `127.0.0.1` loopback review surface for Markdown plans (`.ai/` specs, `DESIGN.md`, `UX.md`), local HTML mockups, and `.diagram.json` / `.diagram.md` architecture specs, or compile `< 35 KiB` zero-CDN interactive SVG/HTML diagrams directly from compact pipe-row or JSON definitions.

## 1. CLI Workflow

Use [scripts/canvas-cli.mjs](scripts/canvas-cli.mjs) (backed by [scripts/canvas-server.mjs](scripts/canvas-server.mjs), [scripts/canvas-ui.mjs](scripts/canvas-ui.mjs), and [scripts/diagram-svg.mjs](scripts/diagram-svg.mjs)):

```bash
node .agents/skills/ssn-canvas/scripts/canvas-cli.mjs render ./system.diagram.md --out ./system.html --json
node .agents/skills/ssn-canvas/scripts/canvas-cli.mjs open ./UX.md --port 4517 --json
node .agents/skills/ssn-canvas/scripts/canvas-cli.mjs await --port 4517 --timeout 120000 --json
node .agents/skills/ssn-canvas/scripts/canvas-cli.mjs pending --port 4517 --json
node .agents/skills/ssn-canvas/scripts/canvas-cli.mjs stop --port 4517 --json
```

### Supported Commands & Diagram Kinds

- `render <spec-file> [--out <file.html|file.svg>]`: compile a JSON or pipe-row diagram spec (`architecture`, `workflow`, `sequence`, `pr-delta`, or conclusion-first `explainer`) into a `< 35 KiB` offline HTML Reach-Lens viewer or standalone `.svg`. `pr-delta` maps encode `added`, `modified`, `removed` (dashed ghost-in-place), and 1-hop `unchanged` context while rejecting subjective risk verdicts.
- `open <file>`: start a loopback review server for `.md`, `.html`, `.diagram.json`, or `.diagram.md` targets.
- `await`: long-poll `/api/await` with claim-TTL recovery until the human reviewer posts annotations or an `approved` / `changes_requested` verdict.
- `pending` / `stop`: inspect queued notes or shut down the loopback server cleanly.

## 2. Security & Offline Guarantees

1. **Loopback-only binding & DNS-rebinding defense**: binds strictly to `127.0.0.1` and validates `Host` and `Origin` headers against loopback allowlists.
2. **Strict offline Content Security Policy**: serves every page with `default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'` — zero external scripts, fonts, logos, or network calls.
3. **Symlink-safe reads & Shadow-DOM isolation**: reads targets with `O_NOFOLLOW` and `lstat` checks, encapsulates review controls in Shadow DOM, and live-reloads file edits over `/api/events`.
