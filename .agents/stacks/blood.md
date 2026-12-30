---
name: blood
description: "SolidStateNetwork Blood 0.0.28 rules for namespaces, explicit pub/priv visibility, ownership, package.blood capabilities, needs/provide DI, blood-browser E2E testing, and unaudited crypto/TLS gates."
paths:
  - "**/*.blood"
  - "**/package.blood"
  - "**/workspace.blood"
  - "**/blood-lint.json"
---

# Blood 0.0.28 Stack Rules

## Namespaces, Visibility & Canonical Owners

- Declare one dotted `namespace` per file (no imports; reference cross-namespace exports with qualified paths such as `ssn.lib.fs.read_text_safe`).
- Always write explicit `pub` on exported items and exported `pub struct` fields, and `priv` on hidden helpers, constants, structs, enums, and private fields. Never leave new top-level helpers bare (`unwired_export`).
- **Extend/reuse the canonical owner, never mirror locally:** reuse `ui.tokens` (`caps: []`), `pkg/html`, `pkg/motion`, and `pkg/verify` instead of duplicating contrast math, JSON/HTML escapers, or spring solvers.
- Keep every `.blood` file focused and strictly within the `300`-line limit (`<= 260` lines target).
- Use `//` and `///` comments only (`/* ... */` block comments are refused by the compiler). Keep one statement per line.

## Idiomatic Blood 0.0.28 Syntax, Build-DSLs & Ownership

- Bind locals with `let x = ...` (mutable until borrowed). Never write `let mut` (rejected with `Code.OldSyntax`). Reserve `mut` for parameters (`mut out: Vec<str>`), call sites (`helper(mut out)`), and `for x in mut xs`.
- Prefer canonical brace closures (`{ x => ... }`, `{ => ... }`) and arrow function types (`A -> B`) over pipe closures (`|x|`).
- Build DSLs from ordinary functions (`docs/style.md` §6): builder first (`mut b: html.Buffer`), `@derive(Copy)` defaulted options second, content callback last.
- Use Rule P′ positional syntax for single-field enum variants: `.Some(v)`, `.None`, `.Ok(v)`, `.Err(e)`, and avoid naming custom enum variants `None`.
- Use `@budget(max_heap_allocs: 0)` on pure non-inlined leaf validators and private `*_no_alloc` test wrappers (note: `@budget` disables inlining).
- Zero `unsafe` in `.blood` source files. Clone heap owners explicitly with `.clone()`. Views (`view T`, `[T]`) do not keep buffers alive; own with `.to_owned()` or `.to_vec()`.
- `Shared<T>` is `linear` (`release*`, `try_unwrap_mutex`); call `x.share()` inside `fork { ... }`. Use `Box<T>` + `.take()` or index arenas for recursive enums.

## Capabilities, Effects & Package Manifests

- Always declare explicit `caps: [...]` in every `package.blood` (keep `test_caps` separate). Depend on granular `std.sys.*` services rather than widening `Host` or `std.os.Libc`.
- Keep `blood-lint.json` at `{"lexicon": true, "cache_keys": true}` (never enable `blood_repo: true` outside `anomalyco/blood`).
- Pin external `.Git` dependencies strictly to full 40- or 64-hex `rev` SHAs; never float branches or tags.
- `Map`, `Set`, and `OrderedMap` are unseeded; use `std.SecureMap` for untrusted keys.
- **Unaudited crypto/TLS gate:** `std.crypto` and `pkg/tls` are pre-alpha and unaudited. Local `std.crypto.Sha256` checksums are allowed for receipts; network TLS and auth crypto require an ADR in `.ai/04-decisions.md`.

## UI, Formal Verification & E2E Testing

- Build static web UIs with pure-Blood `pkg/html` (`html.Buffer`, `json_script`), `ui.tokens` (`caps: []`), and freestanding `src/island.blood`. Never introduce `.css`, `.js`, `.ts`, `.sh`, Python, Rust, or Go files.
- Write unit, `std.Tape` property, and `pkg/verify` model-checking/liveness/conformance tests in sibling `*_tests.blood` files (`provide { std.sys.MemFs }`, `provide { std.tasks.Tasks.Deterministic }`). Avoid `str.clear()` in pure tests (use a fresh `""` or `std.bytes.Bytes.clear()`).
- Write Playwright-style E2E browser tests in `*_e2e_tests.blood` using `ssn.lib.browser` (`blood-browser v0.1.12`) with strict `--allow-origin` loopback locks and ARIA role/name locators.
- Verify changes with `blood check --all-errors`, `blood lint`, `blood test --all-reaching`, and `blood run ssn.verify.main`. Note that `blood test` exits `2` when `0` tests match.
