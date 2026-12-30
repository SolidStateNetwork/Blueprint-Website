---
name: ssn-security
description: Security audit and hardening for secure defaults, diff-focused vulnerability review, auth and input validation, cryptography hygiene, property-based testing, false-positive filtering, supply-chain lockfile dependencies, and GitHub Actions SHA pinning.
license: MIT
---

# SSN Security Audit and Hardening

Use this skill when modifying capability ceilings, cryptography, command execution, file I/O, untrusted input parsing, Blood dependencies (`workspace.blood`, `package.lock`), or GitHub Actions workflows.

## 1. Secure Defaults and Input Boundaries

- Fail closed on malformed, missing, oversized, or ambiguous input.
- Keep Blood `caps:` ceilings minimal in `workspace.blood` and every member `package.blood` (`src/` generator uses `pkg/html` with `caps: []`).
- Use `std.sys.Command` with array-form `cmd.args = [...]`; avoid shell interpolation of untrusted data.
- Validate paths before reading or writing: resolve against the allowed root, reject traversal (`..`), and check `std.sys.Fs.lstat` against symbolic links.
- Use bound parameters (`sql"..."`) via `pkg/sql` and `pkg/sql.sqlite` (`bsqlite`); never concatenate untrusted strings into SQL queries.
- Keep secrets strictly in environment variables or untracked `.env` files. Never print, commit, or embed credentials in logs or tests.

## 2. Diff-Focused Security Audit

Prioritize the attack surface touched by the current diff:

1. Entrypoints: CLI args (`ssn`), loopback HTTP/WS (`ssn.site`), stdio MCP tools (`ssn.mcp`), hooks (`cmd_hooks.blood`), and parsers (`tools/ssn/parsers.blood`).
2. Trust boundaries: user input, repository files, git metadata, and CI event payloads.
3. Privilege transitions: file writes, deletions, process launches, GitHub write tokens, and credential persistence.
4. Cryptography: use standard library `std.crypto.Sha256` and `std.enc.hex_32`; use `std.SecureMap` for untrusted hash-map keys. Never implement custom ciphers.

## 3. Supply-Chain and CI Action Hardening

Run the pure-Blood lockfile and GitHub Actions auditor:

```sh
blood run ssn.security.audit_deps_ci.main -- --strict
blood run ssn.verify.main
```

Key checks performed (implemented in [`.agents/ssn/skills/dev/arch_seam_audit.blood`](../../../.agents/ssn/skills/dev/arch_seam_audit.blood) and [`.agents/ssn/lib/shield_config.blood`](../../../.agents/ssn/lib/shield_config.blood)):

- SHA-256 verification and presence of `workspace.blood` and `package.lock`.
- `pull_request_target` or `workflow_run` jobs checking out untrusted pull request head refs.
- GitHub Actions `uses:` references pinned strictly to 40-hex commit SHAs.
- Write-permission jobs setting `persist-credentials: false` on checkout steps.
- Zero external font/script CDNs and zero duplicate JSON keys in MCP/hooks configs.

## 4. False-Positive Filtering

Before reporting a security issue, verify reachability and exploitability:

- Trace whether untrusted input actually reaches the sink without prior validation.
- Distinguish test fixtures, documentation examples, and intentionally dead strings from executable paths.
- Keep blocking findings when disproof is uncertain; explain exact exploit preconditions and concrete remediation.
