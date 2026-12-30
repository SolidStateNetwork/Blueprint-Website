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
        Dep { name: "bsqlite", source: .Blood, caps: [.Clock, .Fs, .Stdio] }
    ]
}
```

## External `.Git` Dependencies & `Grant` Rules

- Official packages use `source: .Blood` (resolved at the pinned `toolchain` version) and are locked in `package.lock`.
- Third-party `.Git` dependencies must pin a full 40- or 64-hex `rev` SHA (never float branches or tags).
- Transitive capabilities and `allow_ffi` require `Grant { via: ["direct", "transitive"], caps: [...] }` inside `workspace.blood`.
- Inspect any package before hand-rolling helpers: `blood pkg add <name>`, `blood map '<name>.*' --docs`, `blood show --docs <sym>`.

## Key First-Party Packages

- **Storage:** `bsqlite` (pure-Blood SQLite 3 + WAL + FTS5), `sql` (`sql.sqlite`, `sql.pg`), `pg`, `kv`, `redis`.
- **Networking & RPC:** `http` (HTTP/1.1, HTTP/2, router, OpenAPI, SSE, WebSockets), `grpc`, `jsonrpc`, `mcp`, `mcp.stdio`.
- **UI & Motion:** `ui` (native GPU), `ui.web` (browser/WASM), `tui`, `terminal`, `motion`.
- **Data & Verification:** `std.json`, `csv`, `toml`, `yaml`, `xml`, `md`, `mermaid`, `svg`, `pdf`, `regex`, `diff`, `verify`.
- **Unaudited warning:** `std.crypto`, `pkg/tls`, `http.tls`, `jwt`, `bls`, `kzg`, and `secp256k1` are pre-alpha and unaudited; record an ADR in `.ai/04-decisions.md` before using them for production security boundaries.
