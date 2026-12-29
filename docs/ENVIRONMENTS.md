# Environments & Tooling (`docs/ENVIRONMENTS.md`)

## 1. Prerequisites (100% Blood v0.0.26)

- **Blood Toolchain:** `anomalyco/blood` `v0.0.26` (bootstrapped and SHA-256 verified via `./ssn bootstrap` into `$HOME/.blood/toolchains/v0.0.26`).
- **System Compiler:** `clang` (used by Blood native backend; Ubuntu `clang` 18+ or platform equivalent).
- **Single Verified Toolchain:** Zero external scripting runtimes or browser test wrappers required. All build, governance, shield, MCP, CDP audit, and launch checks run in pure Blood via `./ssn`.
- **Git Hooks:** Activate the versioned secret and governance shield once per clone:
  ```sh
  git config core.hooksPath .githooks
  ```
- **Multi-Harness Init & Health Check:** Initialize the Blood stack projections and verify local wiring:
  ```sh
  ./ssn init --stack blood
  ./ssn doctor
  ```

## 2. Higgsfield Connection (Zero-Secret Setup)

Never store Higgsfield API keys or session tokens inside this repository.

- **MCP Clients:** Connect the official remote MCP server `https://mcp.higgsfield.ai/mcp` via OAuth connector in client settings.
- **CLI Workflow:** Authenticate locally with `higgsfield auth login` and verify via `higgsfield account status` before running any approved generation job.

## 3. Headless Chrome CDP Verification

`./ssn ui-verify` and `./ssn visual-audit` use the pure-Blood loopback HTTP server and RFC 6455 WebSocket CDP client (`tools/ssn_audit/`) against a local Chromium or Google Chrome binary (override via `CHROME_PATH` if installed in a custom path).

Run the responsive (`1440px` + `390px`) and light/dark WCAG 2.1 AA verification suite after `./ssn build`:

```sh
./ssn build
./ssn ui-verify
```
