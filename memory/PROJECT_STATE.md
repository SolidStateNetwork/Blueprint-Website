# Project State (`memory/PROJECT_STATE.md`)

- **Repository:** `SolidStateNetwork/Blueprint-Website` (Stand-0 GitHub Template Repository)
- **Display Name:** Blueprint: Website
- **Stack:** 100% Pure Blood `v0.0.28` (`anomalyco/blood`, SHA-256 locked in `package.lock`), official `pkg/html`, typed Pure-Blood stylesheet AST (`src/styles/{css_ast,tokens,site_styles}.blood` -> `/_blood/site.<hash>.css`), self-hosted Inter & JetBrains Mono `.woff2` fonts (`public/fonts/`), zero-JS progressive HTML/CSS with optional `wasm32` island (`src/island.blood`), and native Pure-Blood HTTP/1.1 server (`site.server.main`)
- **Workspace Members (`workspace.blood`):**
  - `src` (`site`) — static generator (`site.main`) and HTTP/1.1 production server (`site.server.main`)
  - `.agents/ssn` (`ssn`) — governance (`ssn.verify.main`), harness compiler & doctor (`ssn.init.main`), hooks (`ssn.hooks.*`), local `bsqlite` stdio MCP (`ssn.mcp.main`), skill CLIs, and website commands (`ssn.site.{kickoff,check_launch,verify_tokens,ui_verify}.main`)
- **Headless Verification:** `context-dot-dev/blood-browser v0.1.12` locked to loopback airgap (`--allow-origin http://127.0.0.1:<port> --allow-private-networks`) for `1440x900` & `390x844` Light/Dark WCAG 2.1 AA audits
- **Bundled Skills (15 Canonical MIT Skills):** `ssn-blood`, `ssn-e2e`, `ssn-dev`, `ssn-ship`, `ssn-security`, `ssn-design`, `ssn-ux`, `ssn-motion`, `ssn-visual-audit`, `ssn-canvas`, `ssn-docs`, `site-kickoff` (`invocation: user`), `site-ui`, `site-copy-de`, `site-seo-cro`
- **Last Verified:** 2026-12-30 (`[BB-001]`)
