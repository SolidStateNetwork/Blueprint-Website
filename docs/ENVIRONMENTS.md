# Environments & Tooling (`docs/ENVIRONMENTS.md`)

## 1. Local & Cloud VM Prerequisites

- **Node.js:** `>= 22.12` (`npm ci`)
- **Python:** `3.12+` (stdlib only for verification scripts; `python3` on Linux/macOS/Cloud VM, `python` on Windows)
- **Git Hooks:** Activate the versioned secret shield once per clone:
  ```bash
  git config core.hooksPath .githooks
  ```

## 2. Higgsfield Connection (Zero-Secret Setup)

Never store Higgsfield API keys or session tokens inside this repository.

- **MCP Clients (Antigravity / Claude Desktop / claude.ai):**
  Connect the official remote MCP server `https://mcp.higgsfield.ai/mcp` via OAuth connector in client settings.
- **CLI Workflow (Local Workstation / Claude Code):**
  ```bash
  npm install -g @higgsfield/cli
  higgsfield auth login
  ```
  Verify authentication with `higgsfield account status` before running any generation job.

## 3. Playwright & WCAG Verification

- **Linux / macOS / Windows / Cloud VM / CI:**
  Install Chromium once if not already cached:
  ```bash
  npx playwright install chromium
  ```
  Then run:
  ```bash
  npm run ui:verify
  ```
- **Termux (Android):** Never install Playwright directly inside Termux; delegate browser checks to an Ubuntu `proot-distro` environment or run them in GitHub Actions CI.
