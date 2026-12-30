# Blood 0.0.28 Idioms and Traps

## Preferred Forms

| Prefer | Avoid | Reason |
| --- | --- | --- |
| `let i = 0` | `let mut i = 0` | `let` is mutable until borrowed; `let mut` fails with `Code.OldSyntax`. |
| `.Some(v)`, `.None`, `.Ok(v)`, `.Err(e)` | `Option.Some { value: v }`, `Result.Ok { value: v }` | Rule P′ positional syntax for single-field enum variants. |
| `if x is .Some(v) { ... }` | Verbose `match` with wildcard arm | Cleaner pattern guards; also works with `while` and `let ... else`. |
| `//` and `///` | `/* ... */` | Block comments are refused by the Blood parser. |
| `pub fn` / `priv fn` | Bare top-level functions | Explicit visibility prepares cleanly for `pub`-only rules. |
| `x.to_owned()`, `slice.to_vec()` | Returning views to local buffers | Views do not retain backing memory. |
| `std.SecureMap` | `Map` / `Set` for untrusted keys | Standard `Map` and `Set` are unseeded. |

## Common Diagnostics & Pitfalls

- **`callee_facts` cascades:** Fix the first reported type or effect failure before touching downstream callers.
- **Recursive enum cloning:** `match move` on implicitly recursive enums can deep-clone tails; prefer `Box<T>` + `.take()` or index arenas.
- **Stored closures:** Stored `fn(...)` values cannot capture local state; `layer` definitions cannot capture `mut` borrows.
- **`defer` scope:** `defer` runs on structured exits, not traps.
- **Zero matched tests:** `blood test` exits with status `2` when no test matches a filter.
- **`for x in mut xs`:** Cannot alias `xs` inside the loop body.
- **Secrets:** Use `std.crypto.Secret` when volatile zeroization is required.
