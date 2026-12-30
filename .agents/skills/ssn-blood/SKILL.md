---
name: ssn-blood
description: "Blood 0.0.28 language workflow for namespaces, pub/priv visibility, ownership, capabilities/needs/provide DI, package.blood manifests, bsqlite, http, ui.tokens, html, motion, std.Tape property testing, and verify model checking."
license: MIT
---
# SSN Blood Engineering Skill

Use this skill when writing, refactoring, checking, linting, testing, or debugging Blood (`*.blood`), `package.blood`, `workspace.blood`, or `blood-lint.json` files.

## 1. Core Workflow & Canonical Owners

Start by querying live signatures from the compiler instead of guessing APIs:

```bash
blood map --sig 'ui.tokens.*'
blood show --docs html.Buffer.json_script
blood check --all-errors
blood lint
blood test --all-reaching
```

- **Extend/reuse the canonical owner, never mirror locally:** reuse `ui.tokens` (contrast & design scales), `pkg/html` (`html.Buffer`, `element_with`, `json_script`, `Url`, CSS validation), `pkg/motion` (`Token`, `Spring`, `Ease`, `segment`, `pose`), and `pkg/verify` (`spec`, `try_explore`, `try_liveness`, `conform`, `breaks`, `property`) instead of duplicating helpers locally.
- **Module & file discipline:** one dotted `namespace` per file, qualified cross-namespace references (no import blocks), explicit `pub` on exported items/fields and `priv` on hidden helpers/types/fields, `<= 300` lines per `.blood` file, `//` and `///` comments only (`/* ... */` is rejected), zero `unsafe`.
- **Canonical `v0.0.28` syntax:** bind locals with `let x = ...` (never `let mut`). Use brace closures (`{ x => ... }`, `{ => ... }`) and arrow function types (`A -> B`) rather than pipe closures (`|x|`).
- **Build DSLs (`docs/style.md` §6):** order ordinary builder functions as `(mut builder, @derive(Copy) Options, body_fn)` with defaulted options fields instead of `f` + `f_with` twins or raw string concatenation.
- **`blood-lint.json` keys:** `{"lexicon": true, "cache_keys": true}` (optional `"affine": [...]` and `"allow": [...]`). Do **not** enable `"blood_repo": true` outside the `anomalyco/blood` compiler repository.

## 2. Ownership, Capabilities & Performance Budgets

- **Ownership:** bare parameters borrow, `mut` borrows exclusively, and `move` transfers ownership. Views (`view T`, `[T]`) do not retain backing buffers; own via `.to_owned()` or `.to_vec()`.
- **Linear & recursive data:** `Shared<T>` is linear (`release*`, `try_unwrap_mutex`); call `x.share()` inside `fork { ... }`. Use `Box<T>` + `.take()` or index arenas for recursive enums.
- **Least privilege:** declare explicit `caps: [...]` in every `package.blood`, keep `test_caps` separate, and prefer granular `std.sys.*` services over `Host` or `std.os.Libc`. Pure packages (`ui.tokens`, `html`, `motion`) declare `caps: []`.
- **Allocation budgets:** use `@budget(max_heap_allocs: 0)` on pure non-inlined leaf validators and private `*_no_alloc` test wrappers. Because `@budget` stops LLVM inlining, never attach it blindly to tiny hot-path getters.
- **Untrusted keys & unaudited crypto:** use `std.SecureMap` for untrusted keys. `std.crypto` and `pkg/tls` are pre-alpha and unaudited; local `std.crypto.Sha256` checksums are allowed for receipts, while network TLS and auth crypto require an ADR in `.ai/04-decisions.md`.

## 3. Testing, Property Tests & Formal Verification

- Place unit, property, and model-checking tests in sibling `*_tests.blood` files.
- Replace real I/O and clocks with `provide { std.sys.MemFs }` and `provide { std.tasks.Tasks.Deterministic }`.
- Use `std.Tape` / `verify.property` for shrinking property-based tests (escaping breakouts, round-trips, contrast matrices).
- Use `verify.spec`, `Spec.try_explore`, `Spec.try_liveness`, `Spec.conform`, and `verify.breaks` / `verify.assert_all_break` for exhaustive safety, liveness, conformance, and mutation gates.
- Note that `blood test` exits `2` when `0` tests match the filter.

## 4. Reference Guides

- [idioms-and-traps.md](./references/idioms-and-traps.md) - Idiomatic Blood 0.0.28 forms, ownership pitfalls, and diagnostic fixes
- [capabilities-and-packages.md](./references/capabilities-and-packages.md) - `package.blood` caps, `Grant` chains, `ui.tokens`, `html`, `motion`, `verify`, `bsqlite`, `http`, `mcp`, and `blood pkg` commands
