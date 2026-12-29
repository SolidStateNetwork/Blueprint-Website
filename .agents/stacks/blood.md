---
name: blood
description: "SolidStateNetwork Blood v0.0.26 rules for zero-RC ownership, explicit capabilities, pkg/html escaping, <=300-line modules, and MemFs tests."
paths:
  - "**/*.blood"
  - "**/package.blood"
  - "**/workspace.blood"
---

# Blood v0.0.26 Stack Rules

## Toolchain & Module Standards

- Pin `toolchain: "0.0.26"` in `workspace.blood` and keep `package.lock` committed.
- Use `//` and `///` comments exclusively (`/* ... */` block comments are rejected by the Blood compiler).
- Keep one statement per line, use empty blocks as `{}`, and keep every `.blood` module `<= 300` lines.
- Declare minimal explicit `caps: [...]` and `test_caps: [...]` in every `package.blood` manifest. Library packages in `deps` must not define `pub fn main()` providing `std.sys.Host`.

## Ownership & Borrowing (Zero-RC)

- Parameters borrow by default; mark mutations with `mut` and ownership transfers with `move`.
- Views do not keep backing buffers alive. Own a `view T` with `.to_owned()` and a slice `[T]` with `.to_vec()`.
- Avoid unnecessary `.clone()` calls; a local's final use moves automatically.
- `Map`, `Set`, and `OrderedMap` are unseeded; use `std.SecureMap` whenever keys come from untrusted input.
- Remember that `match` copies enum payloads; use `std.crypto.Secret` for sensitive buffers requiring zeroization.

## Effects, Safety & Web Rendering

- Express host authority through narrow `needs { ... }` and explicit `fails { ... }` signatures. Push `provide { std.sys.Host }` strictly to `pub fn main()`.
- Escape every dynamic HTML text node, attribute, URL, and JSON-LD string through `pkg/html` (`html.escape_text`, `html.escape_attr`, `html.Url.parse`) and escape `<` as `\u003c` inside `<script type="application/ld+json">`.
- Keep `src/styles/site.css` strictly bound to `var(--site-*)` tokens defined in `src/styles/tokens.css`.
- Use `sql"..."` bound parameters via `pkg/sql` and `pkg/sql.sqlite` (`bsqlite`); never concatenate untrusted strings into SQL text.
- Handle subprocess invocation with `std.sys.command(...)` argument builders without shell interpolation.

## Testing Discipline

- Write deterministic sibling `*_tests.blood` modules using `provide { std.sys.MemFs }` and `std.sys.Clock.Fixed` instead of touching host disk or network.
- Verify every change with `blood check --all-errors`, `blood lint`, `blood test --all-reaching`, `./ssn verify-all`, and `./ssn ui-verify`.
