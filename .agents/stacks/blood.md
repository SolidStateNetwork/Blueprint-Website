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

## Namespaces, Visibility & Module Discipline

- Declare one dotted `namespace` per file (no imports; reference cross-namespace exports with qualified paths such as `ssn.lib.fs.read_text_safe`).
- Always write explicit `pub` on exported items and exported `pub struct` fields, and `priv` on hidden helpers, constants, structs, enums, and private fields. Never leave new top-level helpers bare.
- Keep every `.blood` file focused and strictly within the `300`-line limit (`<= 260` lines target).
- Use `//` and `///` comments only (`/* ... */` block comments are refused by the compiler). Keep one statement per line.

## Idiomatic Blood 0.0.28 Syntax & Ownership

- Bind locals with `let x = ...` (mutable until borrowed). Never write `let mut` (rejected with `Code.OldSyntax`). Reserve `mut` for parameters (`mut out: Vec<str>`), call sites (`helper(mut out)`), and `for x in mut xs`.
- Use Rule P′ positional syntax for single-field enum variants: `.Some(v)`, `.None`, `.Ok(v)`, `.Err(e)`, and prefer `is` / `let ... else` pattern checks.
- Zero `unsafe` in `.blood` source files. Clone heap owners explicitly with `.clone()`.
- Views (`view T`, `[T]`) do not keep buffers alive; take ownership with `.to_owned()` or `.to_vec()`.
- `Shared<T>` is `linear` (`release*`, `try_unwrap_mutex`); call `x.share()` inside `fork { ... }`. Use `Box<T>` + `.take()` or index arenas for recursive enums.
- Omit integer suffixes when types flow from context; use char literals (`'\n'`, `','`, `' '`) instead of raw ASCII integers.

## Capabilities, Effects & Package Manifests

- Always declare explicit `caps: [...]` in every `package.blood` (an omitted `caps` field grants unrestricted host access). Keep `test_caps` separate from runtime `caps`.
- Depend on granular `std.sys.*` services (`std.sys.Fs`, `std.sys.Env`, `std.sys.Stdio`, `std.sys.Process`, `std.sys.Clock`, `std.sys.Net`) rather than widening `Host` or `std.os.Libc`.
- Pin external `.Git` dependencies strictly to full 40- or 64-hex `rev` SHAs; never float branches or tags.
- `Map`, `Set`, and `OrderedMap` are unseeded (not HashDoS-safe); use `std.SecureMap` for untrusted keys.
- **Unaudited crypto/TLS gate:** Blood's `std.crypto` and `pkg/tls` are pre-alpha and unaudited. Local integrity checksums (`std.crypto.Sha256`) are allowed for receipts; network TLS (`tls`, `http.tls`) and auth crypto (`jwt`, `bls`, `kzg`, `secp256k1`) require an explicit ADR in `.ai/04-decisions.md`.

## UI, Testing & Playwright-Style E2E Verification

- Build native GPU apps with `pkg/ui` + `pkg/motion` and browser/WASM UIs with `ui.web`. Never introduce Node.js, TypeScript, Python, Rust, or Go files.
- Write unit and property tests in sibling `*_tests.blood` files using `provide { std.sys.MemFs }` and `provide { std.tasks.Tasks.Deterministic }`. Use `std.Tape` for shrinking property-based tests.
- Write Playwright-style E2E browser tests in `*_e2e_tests.blood` using `ssn.lib.browser` (`blood-browser v0.1.12`) with strict `--allow-origin` loopback locks and ARIA role/name locators (`fill_role`, `click_role`, `wait_role`, `expect_text`, `screenshot_png`).
- Verify changes with `blood check`, `blood lint`, `blood test --all-reaching`, and `blood run ssn.verify.main`. Note that `blood test` exits `2` when `0` tests match.
