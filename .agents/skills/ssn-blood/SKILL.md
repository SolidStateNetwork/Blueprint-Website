---
name: ssn-blood
description: "Blood 0.0.28 language workflow for namespaces, pub/priv visibility, ownership, capabilities/needs/provide DI, package.blood manifests, bsqlite, http, ui/ui.web, std.Tape property testing, and verify model checking."
license: MIT
---
# SSN Blood Engineering Skill

Use this skill when writing, refactoring, checking, linting, testing, or debugging Blood (`*.blood`), `package.blood`, `workspace.blood`, or `blood-lint.json` files.

## 1. Core Workflow

Start by querying live signatures from the compiler instead of guessing APIs:

```bash
blood map --sig 'std.sys.*'
blood show --docs std.sys.Fs.read_text
blood check
blood lint
blood test --all-reaching
```

- Declare one dotted `namespace` per file; reference cross-namespace exports with qualified paths (no import blocks).
- Mark every exported symbol and exported struct field `pub`, and every internal helper, constant, struct, enum, or private field `priv`.
- Keep every `.blood` file strictly `<= 300` lines.
- Use `//` and `///` comments only (`/* ... */` is rejected).
- Bind locals with `let x = ...` (never `let mut`). Use `mut` only on parameters, call sites, and `for x in mut xs`.

## 2. Ownership, Capabilities & Services

- **Ownership:** Bare parameters borrow, `mut` borrows exclusively, and `move` transfers ownership. Views (`view T`, `[T]`) do not keep backing buffers alive; clone into owned storage with `.to_owned()` or `.to_vec()`.
- **Linear & recursive data:** `Shared<T>` is linear (`release*`, `try_unwrap_mutex`); call `x.share()` inside `fork { ... }`. Use `Box<T>` + `.take()` or index arenas for recursive enums.
- **Least privilege:** Declare explicit `caps: [...]` in every `package.blood`. Keep `test_caps` separate. Depend on granular `std.sys.*` services rather than `Host` or `std.os.Libc`.
- **Untrusted keys:** Use `std.SecureMap` instead of unseeded `Map`, `Set`, or `OrderedMap` for untrusted input keys.
- **Unaudited crypto/TLS:** `std.crypto` and `pkg/tls` are pre-alpha and unaudited. Local `std.crypto.Sha256` checksums are permitted for receipts; network TLS (`tls`, `http.tls`) and auth crypto (`jwt`, `bls`, `kzg`, `secp256k1`) require an ADR in `.ai/04-decisions.md`.

## 3. Testing, Property Tests & Model Checking

- Place unit and property tests in sibling `*_tests.blood` files.
- Replace real I/O and clocks with `provide { std.sys.MemFs }` and `provide { std.tasks.Tasks.Deterministic }`.
- Use `std.Tape` for shrinking property-based tests and `verify` for finite-state model checking.
- Note that `blood test` exits `2` when `0` tests match the filter.

## 4. Reference Guides

- [idioms-and-traps.md](./references/idioms-and-traps.md) - Idiomatic Blood 0.0.28 forms, ownership pitfalls, and diagnostic fixes
- [capabilities-and-packages.md](./references/capabilities-and-packages.md) - `package.blood` caps, `Grant` chains, `bsqlite`, `http`, `mcp`, `ui`/`ui.web`, and `blood pkg` commands
