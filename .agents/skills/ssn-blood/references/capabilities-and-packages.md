# Blood Capabilities, Grants, and First-Party Packages

## Least-Privilege Manifests

Every `package.blood` must declare explicit `caps: [...]` (omitting `caps` allows all host access). Keep `test_caps` separate from runtime `caps`:

```blood
Package {
    name: "app"
    entry: "app.main"
    caps: [.Fs, .Stdio, .Clock]
    test_caps: [.Fs, .Stdio, .Clock, .Net, .Process]
    deps: [
        Dep { name: "html", source: .Blood }
        Dep { name: "ui.tokens", source: .Blood }
        Dep { name: "motion", source: .Blood }
    ]
    test_deps: [
        Dep { name: "verify", source: .Blood }
    ]
}
```

## External `.Git` Dependencies & `Grant` Rules

- Official packages use `source: .Blood` (resolved at the pinned `toolchain` version) and are locked in `package.lock`.
- Third-party `.Git` dependencies must pin a full 40- or 64-hex `rev` SHA (never float branches or tags).
- Transitive capabilities and `allow_ffi` require `Grant { via: ["direct", "transitive"], caps: [...] }` inside `workspace.blood`.
- Inspect any package before hand-rolling helpers: `blood pkg search <kw>`, `blood pkg add <name> --dry-run`, `blood map '<name>.*' --docs`, `blood show --docs <sym>`.

## Key First-Party Packages

- **Pure Web / UI / Verification (`caps: []`, zero C, zero FFI):**
  - `ui.tokens` — zero-alloc WCAG 2.1 contrast (`relative_luminance`, `contrast_ratio`, `meets_aa`, `meets_aa_large`, `meets_aaa`), spacing/radius/border scales, and OKLCH 5-tier `Tone`/`Ink` design roles.
  - `html` — sealed `Html`, `Buffer` (`doctype`, `element_with`, `void_element_with`, `json_script`, `with_rollback`), `Url`, `Css`, `is_safe_css_value`, and `html.strict`.
  - `motion` — closed-form spring solver (`Spring`, `Token`, `segment`, `pose`), built-in tokens (`INSTANT`, `SNAP`, `SETTLE`, `REFLOW`, `GLIDE`, `MORPH`, `POP`, `SWIFT`), and analytic `Ease` curves (`snap`, `whip`, `glide`, `crisp`, `exit`).
  - `verify` (`test_only: true`) — finite-state exploration (`spec`, `try_explore`), weak-fairness liveness (`try_liveness`), SUT conformance (`conform`), mutation gates (`breaks`, `assert_all_break`), and `std.Tape` shrinking property tests (`property`).
- **Storage:** `bsqlite` (pure-Blood SQLite 3 + WAL + FTS5), `sql` (`sql.sqlite`, `sql.pg`), `pg`, `kv`, `redis`.
- **Networking & RPC:** `http` (HTTP/1.1, HTTP/2, router, OpenAPI, SSE, WebSockets), `grpc`, `jsonrpc`, `mcp`, `mcp.stdio`.
- **Native UI & Terminal:** `ui` (native GPU, requires `allow_ffi: true`), `tui`, `terminal`.
- **Data:** `std.json`, `csv`, `toml`, `yaml`, `xml`, `md`, `mermaid`, `svg`, `pdf`, `regex`, `diff`.
- **Unaudited warning:** `std.crypto`, `pkg/tls`, `http.tls`, `jwt`, `bls`, `kzg`, and `secp256k1` are pre-alpha and unaudited; record an ADR in `.ai/04-decisions.md` before using them for production security boundaries.
