# Blood 0.0.28 Idioms and Traps

## Preferred Forms

| Prefer | Avoid | Reason |
| --- | --- | --- |
| `let i = 0` | `let mut i = 0` | `let` is mutable until borrowed; `let mut` fails with `Code.OldSyntax`. |
| `xs.filter { x => x.ok }`, `A -> B`, `{ => ... }` | `xs.filter(\|x\| x.ok)`, `\|A\| -> B` | Canonical `v0.0.28` brace closures and arrow function types. |
| `.Some(v)`, `.None`, `.Ok(v)`, `.Err(e)` | `Option.Some { value: v }`, `Result.Ok { value: v }` | Rule P′ positional syntax for single-field enum variants. |
| `if x is .Some(v) { ... }` | Verbose `match` with wildcard arm | Cleaner pattern guards; also works with `while` and `let ... else`. |
| `options: Options = Options {}` (`@derive(Copy)`) | `f` + `f_with` twin functions | Single function with defaulted trailing `Options` struct (`docs/style.md` §5). |
| `fn write_x(mut b: html.Buffer, opts: XOpts, body: (mut html.Buffer) -> ())` | Raw string concatenation (`out.push_str("<div...")`) | Build-DSL convention (`docs/style.md` §6): builder first, options, body callback last. |
| Domain variant names (`Absent`, `Hidden`, `Clamp`) | Custom enum variant named `None` | Avoids collisions with `Option.None` in leading-dot expressions. |
| `//` and `///` | `/* ... */` | Block comments are refused by the Blood parser. |
| `pub fn` / `priv fn` | Bare top-level functions | Bare `fn` is public and triggers `unwired_export` in binary packages. |
| `x.to_owned()`, `slice.to_vec()` | Returning views to local buffers | Views do not retain backing memory. |
| `std.SecureMap` | `Map` / `Set` for untrusted keys | Standard `Map` and `Set` are unseeded. |

## Common Diagnostics & Pitfalls

- **`@budget(max_heap_allocs: 0)` stops inlining:** attach it to pure non-inlined leaf validators or private `*_no_alloc` test wrappers, not tiny hot-path getters.
- **`str.clear()` taints pure tests:** `std.text.clear` calls `std.rt.str_clear` and demotes pure tests to uncacheable `HostEffectful`. Use a fresh `let s = ""` or reuse `std.bytes.Bytes` (`.clear()` only resets `len`).
- **Private associated methods:** `priv fn Type.method(...)` is visible only in its own file. Use free `priv fn helper(...)` for sibling files in the same namespace.
- **No `Vec.first()`, `Vec.last()`, `Vec.iter()`, or `Map.iter()`:** use `v.get_view(0)`, `for x in v`, `for x in mut v`, or `m.for_each(...)`.
- **`assertless_test` naming:** test bodies without `assert`/`fail`/`?` must call a helper named `assert*`, `expect*`, `check*`, or `verify*`.
- **`callee_facts` cascades:** fix the first reported type or effect failure before touching downstream callers.
- **Recursive enum cloning:** `match move` on implicitly recursive enums can deep-clone tails; prefer `Box<T>` + `.take()` or index arenas.
- **Stored closures:** stored `fn(...)` values cannot capture local state; `layer` definitions cannot capture `mut` borrows.
- **`defer` scope:** `defer` runs on structured exits, not traps.
- **Zero matched tests:** `blood test` exits with status `2` when no test matches a filter.
- **`for x in mut xs`:** cannot alias `xs` inside the loop body.
- **Secrets:** use `std.crypto.Secret` when volatile zeroization is required.
