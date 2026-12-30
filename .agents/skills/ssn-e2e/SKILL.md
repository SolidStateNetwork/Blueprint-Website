---
name: ssn-e2e
description: "Pure-Blood Playwright-style end-to-end browser testing via blood-browser v0.1.12 with ARIA role/name locators, auto-waiting assertions, accessibility tree snapshots, screenshots, and strict origin locking."
license: MIT
---
# SSN Pure-Blood E2E Browser Testing (`blood-browser`)

Use this skill to verify login form flows, accessibility tree snapshot assertions, and headless screenshot capture end to end (E2E) in **`blood-browser` (`v0.1.12`)** directly from Blood — zero Node.js, zero `playwright-core`, zero Chrome/Chromium, and zero `.js` test files.

## 1. Security & Isolation Rules

- Lock every session to explicit origins via `--allow-origin http://127.0.0.1:<port>` (loopback only for automated tests).
- Never pass plaintext passwords through CLI flags or logs; use `fill_secret` with an environment variable name when testing credential flows.
- Because `blood-browser` has not undergone an external security audit, do not browse untrusted external sites on hosts containing secrets.

## 2. Declarative E2E Runner CLI

```bash
blood run ssn.e2e.main -- --doctor
blood run ssn.e2e.main -- --url http://127.0.0.1:18080/ --spec e2e-flow.json --viewport 1280x800 --shots-dir .ai/.local/shots --trace
blood run ssn.e2e.main -- --html demo.html --viewport 1280x720 --json
```

## 3. Pure-Blood `*_e2e_tests.blood` API (`ssn.lib.browser`)

Drive stateful multi-step flows directly from `blood test` using ARIA role/name locators first, then visible text, then stable CSS selectors:

```blood
let sess = ssn.lib.browser.Session.open_loopback("http://127.0.0.1:18080", 1280, 800)?
defer sess.close()
sess.goto("http://127.0.0.1:18080/")?
sess.fill_role("textbox", "Email", "ada@solidstate.network")?
sess.click_role("button", "Continue")?
sess.wait_role("heading", "Workspace Ready", 5_000)?
let tree = sess.a11y_tree()?
sess.expect_text("#status-badge", "Active")?
sess.screenshot_png(".ai/.local/shots/dashboard.png")?
```

## 4. Platform Behavior

- **Linux (`x86_64` AVX2+, `arm64`) & macOS (`arm64` 15+):** full stateful `blood-browser mcp` stdio session and `serve --cdp`.
- **Windows `x64`:** single-shot CLI helpers (`eval`, `extract`, `screenshot`, `html`, `markdown`) run natively; use WSL2 for stateful `mcp` and `serve --cdp` sessions.

## Reference Guide

- [locators-and-assertions.md](./references/locators-and-assertions.md) - Locator priority, declarative JSON flow spec, 4-state `UX.md` verification, and failure triage
