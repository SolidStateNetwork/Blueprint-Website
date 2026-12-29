---
name: ssn-security
description: Security audit and hardening for secure defaults, diff-focused vulnerability review, auth and input validation, cryptography hygiene, property-based testing, false-positive filtering, supply-chain lockfile dependencies, and GitHub Actions pull_request_target SHA pinning.
license: MIT
---

# SSN Security Audit and Hardening

Use this skill when modifying authentication, authorization, cryptography, command execution, file I/O, untrusted input parsing, dependencies, or GitHub Actions workflows.

## 1. Secure Defaults and Input Boundaries

- Fail closed on malformed, missing, oversized, or ambiguous input.
- Use array-form process spawning with `windowsHide: true`; avoid shell interpolation of untrusted data.
- Validate paths before reading or writing: resolve against the allowed root, reject traversal (`..`), and reject symbolic links on sensitive targets.
- Use parameterized queries for SQLite or SQL engines; never concatenate untrusted strings into queries.
- Keep secrets strictly in environment variables or untracked `.env` files. Never print, commit, or embed credentials in logs or tests.

## 2. Diff-Focused Security Audit

Prioritize the attack surface touched by the current diff:

1. Entrypoints: CLI flags, HTTP handlers, MCP tools, hooks, and file parsers.
2. Trust boundaries: user input, repository files, git metadata, external API responses, and CI event payloads.
3. Privilege transitions: file writes, deletions, process launches, GitHub write tokens, and credential persistence.
4. Cryptography: prefer standard library CSPRNG (`crypto.randomBytes`), constant-time comparisons (`crypto.timingSafeEqual`), and SHA-256 or stronger hashes. Never implement custom ciphers.

## 3. Property-Based Testing for Security Invariants

For parsers, validators, path normalizers, and access-control logic, test invariants across generated edge cases:

- Empty strings, max-length payloads, control characters, bidi overrides, null bytes, and duplicate object keys.
- Case variants, trailing slashes, encoded separators, and relative parent escapes.
- Idempotence and round-trip stability on canonicalized identifiers.

## 4. False-Positive Filtering

Before reporting a security issue, verify reachability and exploitability:

- Trace whether untrusted input actually reaches the sink without prior validation.
- Distinguish test fixtures, documentation examples, and intentionally dead strings from executable paths.
- Keep blocking findings when disproof is uncertain; explain exact exploit preconditions and concrete remediation.

## 5. Supply-Chain and CI Action Hardening

Run the static lockfile and GitHub Actions auditor:

```bash
node .agents/skills/ssn-security/scripts/audit-deps-ci.mjs --strict
```

Key checks performed:

- Unpinned npm ranges, wildcard specifiers, tarball URLs, and git dependencies without a 40-hex commit SHA.
- Lifecycle install scripts (`preinstall`, `install`, `postinstall`, `prepare`) in manifests or lockfiles.
- `pull_request_target` or `workflow_run` jobs checking out untrusted pull request head refs.
- GitHub Actions `uses:` references not pinned to a 40-hex commit SHA.
- Write-permission jobs missing `persist-credentials: false` on checkout steps.

## Script

- [audit-deps-ci.mjs](./scripts/audit-deps-ci.mjs) - Zero-dependency lockfile and GitHub Actions security auditor
