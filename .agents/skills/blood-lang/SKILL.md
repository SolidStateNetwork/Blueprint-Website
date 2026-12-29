---
name: blood-lang
description: "Blood v0.0.26 engineering guide covering ownership, effects, capabilities, pkg/html, pkg/mcp, pkg/sql.sqlite, wasm32 islands, and ./ssn CLI workflows."
license: MIT
---

# Blood v0.0.26 Engineering Guide (`blood-lang`)

Use this skill whenever writing, reviewing, testing, or debugging `.blood`, `package.blood`, or `workspace.blood` code inside `Blueprint-Website`.

## 1. Toolchain & Inspection Commands

- Bootstrap pinned Blood `0.0.26` (SHA-256 verified): `./ssn bootstrap`
- Static checks & linting: `blood check --all-errors` and `blood lint`
- Run full test suite: `blood test --all-reaching`
- Inspect live std/package APIs before coding (never guess signatures):
  - `blood guide std`, `blood guide language`, `blood guide packages`, `blood guide traps`
  - `blood map --sig 'html.*'` / `blood map --sig 'mcp.*'` / `blood map --sig 'sql.*'`
  - `blood show --docs <symbol>`
- Build & verify the static website: `./ssn build`, `./ssn verify-all`, `./ssn ui-verify`

## 2. Core Language Rules & Traps

- **Comments:** Only `//` and `///` are allowed (`/* ... */` fails to parse).
- **Bindings:** `let x = ...` is mutable (do not write `let mut`). Use bare `return ()` / `break ()`.
- **Ownership (Zero-RC):** Parameters borrow by default; mark `mut` for exclusive mutation and `move` for ownership transfer. Use `.to_owned()` to copy a `view str` into an owned `str` and `.to_vec()` on slices `[T]`.
- **Effects & Capabilities:** Declare `needs { std.sys.Fs }` / `fails { std.sys.IoError }` on helpers and keep `provide { std.sys.Host }` strictly inside `pub fn main()`. Put transitive dependency grants in `workspace.blood` only (never grant a direct dependency).
- **Security:**
  - Use `std.SecureMap` for untrusted keys (standard `Map`/`Set` are unseeded).
  - Escape HTML text/attributes/URLs via `pkg/html` (`html.escape_text`, `html.escape_attr`, `html.Url.parse`).
  - Escape `<` as `\u003c` inside JSON-LD `<script type="application/ld+json">`.
  - Use parameterized `sql"..."` queries via `pkg/sql` + `pkg/sql.sqlite` (`bsqlite`).
- **Tests:** `blood test` exits `2` when zero tests match. Prefer `provide { std.sys.MemFs }` and `std.sys.Clock.Fixed` for deterministic offline unit tests.
- **Line Budget:** Keep every `.blood` file `<= 300` lines and use LF line endings.

## 3. Workspace Packages in `Blueprint-Website`

| Package | Path | Role |
| :--- | :--- | :--- |
| `site` | `src/` | Pure-Blood static site generator (`pkg/html`, `std.json`, `--site-*` CSS -> `dist/`) |
| `ssn_core` | `tools/ssn_core/` | Shared parsers, hygiene/sovereignty shields, UX/token/seam/CI auditors, harness compiler |
| `ssn_cli` | `tools/ssn_cli/` | Governance CLI, `init`/`doctor`, `kickoff`, `check-launch`, and hook handlers |
| `ssn_mcp` | `tools/ssn_mcp/` | Local stdio MCP server (`pkg/mcp.stdio` + `pkg/sql.sqlite`) |
| `ssn_audit` | `tools/ssn_audit/` | Loopback static server (`pkg/http`) and Headless Chrome CDP + WCAG 2.1 AA verifier |

## 4. Optional `wasm32-unknown-unknown` Islands

When a client site requires rich client-side interactivity beyond progressive HTML/CSS enhancements, compile a freestanding Blood module targeting WebAssembly:

```sh
blood build <entry>.root -o dist/_blood/island.wasm --emit cdylib --target wasm32-unknown-unknown --opt z
```

Always provide static semantic HTML fallback and honor `prefers-reduced-motion: reduce`.
