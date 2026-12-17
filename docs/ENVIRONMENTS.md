# Environments & Tooling (`docs/ENVIRONMENTS.md`)

## 1. Prerequisites (100% Node.js, Cross-Platform)

- **Node.js:** `>= 22.23.4` (`.nvmrc` and CI pin Node `24` LTS; run `npm ci`)
- **Zero Extra Runtimes:** All build, governance, skill-lock, and launch checks run in pure Node.js across Windows, macOS, Linux, and CI.
- **Git Hooks:** Activate the versioned secret shield once per clone (configured automatically in supported agent environments via `.agents/environment.json`):
  ```bash
  git config core.hooksPath .githooks
  ```

## 2. Higgsfield Connection (Zero-Secret Setup)

Never store Higgsfield API keys or session tokens inside this repository.

- **MCP Clients:**
  Connect the official remote MCP server `https://mcp.higgsfield.ai/mcp` via OAuth connector in client settings.
- **CLI Workflow:**
  ```bash
  npm install -g @higgsfield/cli
  higgsfield auth login
  ```
  Verify authentication with `higgsfield account status` before running any generation job.

## 3. Playwright & WCAG Verification

Install headless Chromium once per environment if not already cached:

```bash
npx playwright install chromium
```

Run the responsive (`1440px` + `390px`) and `axe-core` WCAG 2.1 AA verification suite after `npm run build`:

```bash
npm run ui:verify
```
