# Environments & Tooling (`docs/ENVIRONMENTS.md`)

## 1. Prerequisites (100% Blood v0.0.28)

- **Blood Toolchain:** `anomalyco/blood` `v0.0.28` (`linux-x86_64` SHA-256 `6722f48ec0407017595c0539682077132385607710f1657e3766884a6483365b`).
- **System Linker & Fonts:** `clang >= 16`, `lld`, and `fonts-liberation` (Ubuntu 24.04+).
- **Headless Browser:** `context-dot-dev/blood-browser` `v0.1.12` (`linux-x64` SHA-256 `8671c280575f8b568869f02c2dc51c84338bcbe4a8cd6ff359641ea9d3a6fd2c`), installed to `$HOME/.local/bin/blood-browser` or `$HOME/.blood/bin/blood-browser`.

## 2. Multi-Harness Init & Health Check

```sh
blood pkg fetch
blood run ssn.init.main -- --stack blood
blood run ssn.init.main -- --doctor
```

## 3. Loopback Airgap Visual & WCAG 2.1 AA Verification

`blood run ssn.site.ui_verify.main` compiles and spawns `site.server.main` on an ephemeral `127.0.0.1:<port>` loopback socket and executes `blood-browser v0.1.12` with `--allow-origin http://127.0.0.1:<port> --allow-private-networks` across all discovered routes (`1440x900` desktop and `390x844` mobile, Light and Dark modes).

```sh
blood run site.main
blood run ssn.site.ui_verify.main
```
